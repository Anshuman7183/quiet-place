-- Adult books are no longer hidden. They have a genre of their own, "Adult", and lists,
-- searches, suggestions and author pages show them like all others. Only the rows of the
-- home page, "Surprise me" and "Books like it" of other books leave them out. So the
-- mark "is_adult" stays. The pipeline moves the books to the genre.
--
-- "search_catalogue" stays as it was, because the live site uses it until the merge.

-- The same search as before, without the filter for adult books.
drop function public.search_books(
  text, text[], text[], text[], text[], text[], text[], boolean, boolean, text, integer, boolean
);
create function public.search_books(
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
  page integer default 1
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
      f.book_id = any (found.alike) as is_similar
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
      + (k.traits & wanted[6] = 0)::integer * 128 as failing
    from (
      select genres, traits, language, books, false as is_similar
      from public.book_kinds where not has_words
      union all
      select genres, traits, language, 1, is_similar from matches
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
  ),
  results as (
    select * from matches
    union all
    select f.*, 1, false from public.book_filters f where not has_words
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
        'editions', public.count_editions(b.id)
      ) order by t.place), '[]')
      from top t join public.books b on b.id = t.book_id
    )
  ) into result;
  return result;
end;
$$;
revoke execute on function public.search_books from public;
grant execute on function public.search_books to anon, authenticated, pipeline;

-- The most read books, or the oldest ones, as before. Only the home page asks for them
-- without adult books.
drop function public.top_books(text, text, boolean, boolean, integer);
create function public.top_books(
  genre text default null, -- null means any
  language text default null,
  famous boolean default false,
  oldest boolean default false,
  how_many integer default 12,
  without_adult boolean default false -- for the rows of the home page
) returns jsonb
language sql stable set search_path = ''
-- As long as a search: on a busy machine a late row is better than none.
set statement_timeout = '8s'
as $$
  select public.list_books(array(
    with wanted as materialized (
      -- All bits, if any genre will do.
      select case when top_books.genre is null then -1 else (
        select 1::bigint << g.number from public.genres g where g.id = top_books.genre
      ) end as genres
    )
    select f.book_id
    from public.book_filters f, wanted
    where not (top_books.without_adult and f.is_adult)
      and f.genres & wanted.genres <> 0
      and (top_books.language is null or f.language = top_books.language)
      and (not top_books.famous or f.is_famous)
      -- Of the editions that fit, only the first one. They all have the same language.
      and not exists (
        select from public.editions this
        join public.editions other on other.work = this.work and other.place < this.place
        join public.book_filters o on o.book_id = other.book_id
        where this.book_id = f.book_id
          and o.genres & wanted.genres <> 0
          and (not top_books.famous or o.is_famous)
      )
    order by case when top_books.oldest then f.writer_year end, f.popularity desc, f.book_id
    limit least(how_many, 100)
  ));
$$;
revoke execute on function public.top_books from public;
grant execute on function public.top_books to anon, authenticated, pipeline;

-- What comes while somebody types: the only change is that adult books come too.
create or replace function public.refresh_most_read_books(how_many integer default 20000) returns void
language sql set search_path = ''
as $$
  delete from public.most_read_books;
  insert into public.most_read_books
  select top.book_id, top.popularity, array_to_tsvector(public.words_of(
    b.title || ' ' || coalesce((
      select string_agg(p.name, ' ')
      from public.book_people c join public.people p on p.id = c.person_id
      where c.book_id = b.id and c.role <> 'other'
    ), '')
  ))
  from (
    select f.book_id, f.popularity from public.book_filters f
    order by f.popularity desc, f.book_id
    limit how_many
  ) top
  join public.books b on b.id = top.book_id;
$$;
select public.refresh_most_read_books();
create or replace function public.suggest_books(query text) returns jsonb
language plpgsql stable set search_path = ''
set jit = off
set plan_cache_mode = force_custom_plan
as $$
#variable_conflict use_column
declare
  most constant integer := 6;
  typed constant text[] := public.words_of(left(suggest_books.query, 100));
  last_word constant text := typed[cardinality(typed)];
  first_words constant text[] := typed[:cardinality(typed) - 1];
  -- Words are only letters and digits, so quotes are all they need.
  beginning constant text := quote_literal(last_word) || ':*';
  wanted tsquery;
  ending tsquery;
  found integer[];
begin
  if last_word is null then
    return '[]';
  end if;

  select (string_agg(quote_literal(word) || ' & ', '') || beginning)::tsquery into wanted
  from unnest(first_words) as word;
  wanted := coalesce(wanted, beginning::tsquery);
  found := public.one_edition_each(array(
    select m.book_id from public.most_read_books m
    where m.words @@ wanted
    order by m.popularity desc, m.book_id
    limit most * 10 -- a book has a few editions
  ), most);

  -- Fewer than 6: look at all books too. Their lists of words have no "the" and no
  -- endings: "prejudice" is there as "prejudic". So if nothing begins with the last
  -- word as it is typed, try it without its ending. Not before, because "frankens"
  -- would become "franken".
  foreach ending in array array[
    (beginning || 'A')::tsquery, to_tsquery('english', beginning || 'A')
  ] loop
    exit when cardinality(found) = most;
    wanted := plainto_tsquery('english', array_to_string(first_words, ' '));
    -- A common word such as "and" is in no list, so only the words before it count.
    if to_tsvector('english', last_word) <> '' then
      wanted := wanted && ending;
    end if;
    continue when numnode(wanted) = 0;
    found := public.one_edition_each(found || array(
      select f.book_id
      from public.book_search s join public.book_filters f on f.book_id = s.book_id
      where s.search_words @@ wanted
        and ts_filter(s.search_words, '{a}') @@ wanted -- not only in the subjects
        and f.book_id <> all (found)
      order by f.popularity desc, f.book_id
      limit most * 10
    ), most);
    exit when found <> '{}';
  end loop;

  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', b.id,
      'title', b.title,
      -- As in a search: the authors, or else the editors or the translators.
      'authors', (
        select coalesce(jsonb_agg(
          case c.role when 'author' then p.name else p.name || ' (' || c.role || ')' end
          order by p.name
        ), '[]')
        from public.book_people c join public.people p on p.id = c.person_id
        where c.book_id = b.id and c.role = (
          select min(first.role) from public.book_people first -- in ABC order
          where first.book_id = b.id and first.role in ('author', 'translator', 'editor')
        )
      ),
      'primary_genre', b.primary_genre
    ) order by place), '[]')
    from unnest(found) with ordinality as f(book_id, place)
    join public.books b on b.id = f.book_id
  );
end;
$$;

-- The 12 most read books somebody wrote, one edition of each. Without this book and
-- its other editions.
create or replace function public.more_by(person integer, without integer) returns jsonb
language sql stable set search_path = ''
as $$
  select public.list_books(array(
    select f.book_id
    from public.book_people c join public.book_filters f on f.book_id = c.book_id
    where c.person_id = person and c.role = 'author'
      and f.book_id <> without
      and not exists (
        select from public.editions e
        where e.book_id = f.book_id and (e.place > 1 or e.work = (
          select this.work from public.editions this where this.book_id = without
        ))
      )
    order by f.popularity desc, f.book_id
    limit 12
  ));
$$;

-- "Books like it". An adult book is only in the lists of its own genre.
create or replace function public.refresh_most_read_by_kind() returns void
language sql set search_path = '' set work_mem = '64MB'
as $$
  delete from public.most_read_by_kind;
  insert into public.most_read_by_kind
  select genre, language, lived, array_agg(book_id order by place)
  from (
    select g.number as genre, f.language, l.lived, f.book_id,
      row_number() over (
        partition by g.number, f.language, l.lived order by f.popularity desc, f.book_id
      ) as place
    from public.book_filters f
    join public.genres g on f.genres & (1::bigint << g.number) <> 0
    -- Each book counts for its time, if we know it, and for any time.
    cross join lateral (
      select -1 as lived
      union all
      select width_bucket(f.writer_year::integer, array[500, 1500, 1700, 1800, 1900])
      where f.writer_year is not null
    ) l
    where (not f.is_adult or g.id = 'adult')
      and not exists (select from public.editions e where e.book_id = f.book_id and e.place > 1)
  ) ranked
  where place <= 40
  group by genre, language, lived;
$$;
select public.refresh_most_read_by_kind();

-- One of the 1,000 most read books, another one each time. Never an adult book.
create or replace function public.surprise() returns integer
language sql volatile set search_path = ''
as $$
  select book_id from (
    select m.book_id
    from public.most_read_books m join public.book_filters f on f.book_id = m.book_id
    where not f.is_adult
      and not exists (select from public.editions e where e.book_id = m.book_id and e.place > 1)
    order by m.popularity desc, m.book_id
    limit 1000
  ) popular
  order by random() limit 1;
$$;
notify pgrst, 'reload schema';
