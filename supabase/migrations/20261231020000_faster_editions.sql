-- "history" has 80,000 results. Looking up in them which books have other editions took
-- 43 ms, and the search passed 400 ms. Now it goes through the results once instead of
-- three times. Only the query for "spare" is new. The answers are the same.

create or replace function public.search_books(
  query text default '',
  genres text[] default '{}',
  languages text[] default '{}',
  lived text[] default '{}',
  printed text[] default '{}',
  places text[] default '{}',
  ease text[] default '{}',
  with_summary boolean default false,
  famous boolean default false,
  sort text default 'best',
  page integer default 1,
  adult boolean default false
)
returns jsonb
language plpgsql stable set search_path = '' set work_mem = '32MB'
-- Without jit, because compiling this query takes longer than running it.
set jit = off
-- Plan each search anew: a list with 5 books needs another way than one with 80,000.
set plan_cache_mode = force_custom_plan
-- Supabase stops a visitor's request after 3 seconds. If the machine is slow for
-- once, the books come a little later. Everything but a search keeps the 3 seconds.
-- https://docs.postgrest.org/en/stable/references/transactions.html
set statement_timeout = '8s'
-- Supabase tells Postgres that jumping to a single row costs hardly more than reading
-- on. For "history" it then fetched 80,000 rows one by one.
set random_page_cost = 4
as $$
#variable_conflict use_column
declare
  has_words constant boolean := btrim(search_books.query) <> '';
  any_language constant boolean := cardinality(search_books.languages) = 0;
  -- In the order of the bits in "traits".
  trait_names constant text[] := array[
    'lived:before-500', 'lived:500-1500', 'lived:1500-1700', 'lived:1700s', 'lived:1800s',
    'lived:1900s',
    'printed:before-1600', 'printed:1600s', 'printed:1700s', 'printed:1800-1850',
    'printed:1850-1900', 'printed:after-1900',
    'places:quiet-place', 'places:gutenberg', 'places:archive',
    'ease:hard', 'ease:medium', 'ease:easy',
    'extras:summary', 'extras:famous'
  ];
  every_book constant integer := 1 << 20;
  adult_book constant integer := 1 << 21;
  -- The bit of the books to hide, or 0 for none.
  hidden constant integer := case when search_books.adult then 0 else adult_book end;
  wanted_genres bigint;
  -- One number for each filter on traits: lived, printed, places, ease, extras.
  wanted integer[];
  found record; -- the books that fit the words
  every_match integer[];
  spare integer[]; -- further editions of a book that is in the results already
  result jsonb;
begin
  select * into found from public.find_matches(search_books.query);
  every_match := found.in_title || found.elsewhere || found.alike;

  select case when cardinality(search_books.genres) = 0 then -1
    else coalesce(bit_or(1::bigint << g.number) filter (
      where g.id = any (search_books.genres)
    ), 0) end
  into wanted_genres from public.genres g;

  select array_agg(
    case when chosen.names = '{}' then every_book
      else coalesce((
        select bit_or(1 << (t.place::integer - 1))
        from unnest(trait_names) with ordinality as t(name, place)
        where t.name = any (chosen.names)
      ), 0) end
    order by chosen.filter
  )
  into wanted
  from (
    select o.filter, array_remove(array_agg(o.name || ':' || option), null) as names
    from (values
      (1, 'lived', search_books.lived),
      (2, 'printed', search_books.printed),
      (3, 'places', search_books.places),
      (4, 'ease', search_books.ease),
      (5, 'extras', case when search_books.with_summary then array['summary'] else '{}' end),
      (6, 'extras', case when search_books.famous then array['famous'] else '{}' end)
    ) as o(filter, name, options)
    left join lateral unnest(o.options) as option on true
    group by o.filter
  ) chosen;

  -- Of the editions that pass all filters, the first one stands for the others: one
  -- with these words in its title before one that is only similar, then the most read.
  select coalesce(array_agg(e.book_id), '{}') into spare
  from (
    select e.book_id, row_number() over (partition by e.work order by m.fit, e.place) as place
    from (
      select unnest(found.in_title) as book_id, 1 as fit
      union all select unnest(found.elsewhere), 2
      union all select unnest(found.alike), 3
      union all select book_id, 1 from public.editions where not has_words
    ) m
    join public.editions e on e.book_id = m.book_id
    where e.genres & wanted_genres <> 0
      and (any_language or e.language = any (search_books.languages))
      and e.traits & wanted[1] <> 0
      and e.traits & wanted[2] <> 0
      and e.traits & wanted[3] <> 0
      and e.traits & wanted[4] <> 0
      and e.traits & wanted[5] <> 0
      and e.traits & wanted[6] <> 0
  ) e
  where e.place > 1;

  -- Used twice, but reading book_filters twice is faster than keeping a copy.
  with matches as not materialized (
    select f.*,
      case when f.book_id = any (found.elsewhere) then 0.5 else 1 end as fit,
      f.book_id = any (found.alike) as is_similar,
      f.traits & hidden <> 0 and f.book_id <> all (found.in_title) as is_hidden
    from public.book_filters f
    where has_words and f.book_id = any (every_match)
  ),
  -- Every book, or every kind of book if there are no words, with the filters it
  -- does not pass.
  kinds as (
    select k.*,
      (k.genres & wanted_genres = 0)::integer
      + (not (any_language or k.language = any (search_books.languages)))::integer * 2
      + (k.traits & wanted[1] = 0)::integer * 4
      + (k.traits & wanted[2] = 0)::integer * 8
      + (k.traits & wanted[3] = 0)::integer * 16
      + (k.traits & wanted[4] = 0)::integer * 32
      + (k.traits & wanted[5] = 0)::integer * 64
      + (k.traits & wanted[6] = 0)::integer * 128
      + k.is_hidden::integer * 256 as failing
    from (
      select genres, traits, language, books, false as is_similar,
        traits & hidden <> 0 as is_hidden
      from public.book_kinds where not has_words
      union all
      select genres, traits, language, 1, is_similar, is_hidden from matches
    ) k
  ),
  -- Four countings in one pass. In each row only the column it counts by is filled.
  sums as materialized (
    select genres, language, traits, is_similar, failing, sum(books) as books
    from kinds
    group by grouping sets (
      (genres, failing), (language, failing), (traits, failing), (is_similar, failing)
    )
  ),
  counts(filter, option, books) as (
    select 'genres', g.id, sum(s.books)
    from sums s join public.genres g on s.genres & (1::bigint << g.number) <> 0
    where s.failing in (0, 1)
    group by g.id
    union all
    select 'languages', language, sum(books) from sums
    where language is not null and failing in (0, 2) group by language
    union all
    select split_part(t.name, ':', 1), split_part(t.name, ':', 2), sum(s.books)
    from sums s
    join unnest(trait_names) with ordinality as t(name, place)
      on s.traits & (1 << (t.place::integer - 1)) <> 0
      and s.failing in (0, case split_part(t.name, ':', 1)
        when 'lived' then 4 when 'printed' then 8 when 'places' then 16 when 'ease' then 32
        else case t.name when 'extras:summary' then 64 else 128 end
      end)
    group by t.name
    union all
    select 'extras', 'adult', sum(books) from sums
    where traits & adult_book <> 0 and failing in (0, 256) having sum(books) > 0
  ),
  results as (
    select * from matches
    union all
    select f.*, 1, false, f.traits & hidden <> 0 from public.book_filters f where not has_words
  ),
  -- With the limit inside, Postgres only has to keep the best 20 while it reads.
  top as (
    select best.*, row_number() over () as place
    from (
      select r.book_id, r.popularity, r.is_similar
      from results r
      where r.genres & wanted_genres <> 0
        and (any_language or r.language = any (search_books.languages))
        and r.traits & wanted[1] <> 0
        and r.traits & wanted[2] <> 0
        and r.traits & wanted[3] <> 0
        and r.traits & wanted[4] <> 0
        and r.traits & wanted[5] <> 0
        and r.traits & wanted[6] <> 0
        and not r.is_hidden
        and r.book_id <> all (spare)
      order by r.is_similar,
        case when search_books.sort = 'title' then r.title_key end,
        case when search_books.sort = 'author' then nullif(r.author_key, '') end,
        case search_books.sort
          when 'oldest' then r.writer_year when 'newest' then -r.writer_year end,
        case when search_books.sort = 'most-read' then 0
          else r.fit + 0.2 * log(r.popularity + 1) end desc,
        r.popularity desc,
        r.book_id
      limit 20 offset (greatest(search_books.page, 1) - 1) * 20
    ) best
  )
  select jsonb_build_object(
    'total', (
      select coalesce(sum(books), 0) from sums where failing = 0 and is_similar is not null
    ),
    'spare', cardinality(spare),
    'similar', (select coalesce(sum(books), 0) from sums where failing = 0 and is_similar),
    'counts', (
      select coalesce(jsonb_object_agg(by_filter.filter, by_filter.options), '{}')
      from (
        select filter, jsonb_object_agg(option, books) as options from counts group by filter
      ) by_filter
    ),
    'books', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', b.id,
        'title', b.title,
        -- The authors. A book without one shows its editors or its translators.
        'authors', (
          select coalesce(jsonb_agg(
            case bp.role when 'author' then p.name else p.name || ' (' || bp.role || ')' end
            order by p.name
          ), '[]')
          from public.book_people bp join public.people p on p.id = bp.person_id
          where bp.book_id = b.id and bp.role = (
            select min(first.role) from public.book_people first -- in ABC order
            where first.book_id = b.id and first.role in ('author', 'translator', 'editor')
          )
        ),
        'language', b.language,
        'primary_genre', b.primary_genre,
        'host_status', b.host_status,
        'source', b.source,
        'scan_id', b.scan_id,
        'print_year', b.print_year,
        'popularity', t.popularity,
        'is_similar', t.is_similar,
        'editions', public.count_editions(b.id),
        -- The suggestions leave these out.
        'is_adult', (select f.is_adult from public.book_filters f where f.book_id = b.id)
      ) order by t.place), '[]')
      from top t join public.books b on b.id = t.book_id
    )
  ) into result;
  return result;
end;
$$;
