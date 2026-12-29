-- "history" finds 80,000 books. Repeated, it still took 550 ms on the live machine,
-- although its list of books was ready. Three changes make it nearly twice as fast.
-- The answers are the same.
-- 1. find_matches gives lists of book numbers and not a table with a row for each.
-- 2. The filters are counted directly, not first by kind of book.
-- 3. Nothing makes a copy of the 80,000 rows any more.
drop function public.find_matches;

-- Every book that fits the words, as lists of book numbers.
-- 1. Books with all words in the title, the names or the subjects. Word endings
--    may differ. Books with the words in the title or the names fit best.
-- 2. With fewer than 20 of those, also books with nearly the same words. They
--    are marked, so that the site never shows them as if they matched.
-- 3. If the search has only common words, such as "the", books with exactly
--    that title.
create function public.find_matches(
  query text,
  out in_title integer[], -- every word is in the title or a name
  out elsewhere integer[], -- at least one word is only in the subjects
  out alike integer[] -- nearly the same words
)
language plpgsql stable set search_path = ''
-- Always use the index. For "stor" Postgres sometimes guessed that reading the
-- whole table until it has 2,000 books is quicker. That took 600 ms and not 60.
set enable_seqscan = off
as $$
declare
  wanted text := left(public.plain(btrim(query)), 100);
  exact_query tsquery := websearch_to_tsquery('english'::regconfig, wanted);
  -- Only letters and digits: "--of the!" becomes "of the".
  words text := btrim(regexp_replace(wanted, '[^[:alnum:]]+', ' ', 'g'));
  stems text[] := tsvector_to_array(to_tsvector('english'::regconfig, wanted));
  similar_query tsquery;
begin
  in_title := '{}';
  elsewhere := '{}';
  alike := '{}';
  if length(words) < 2 then
    return;
  end if;

  -- True if there is no word to look up: "of the", or "-holmes", which asks for
  -- every book without that word.
  if querytree(exact_query) in ('', 'T') then
    select coalesce(array_agg(b.id), '{}') into in_title
      from public.books b
      -- The same condition as the index books_common_title_idx, so that it is used.
      where to_tsvector('english'::regconfig, b.title) = ''::tsvector
        and btrim(regexp_replace(lower(b.title), '[^[:alnum:]]+', ' ', 'g')) = words;
    return;
  end if;

  -- Every word is common, and the search only asks for all of them. A search with
  -- quotes, "or" or a minus sign looks different here: 'art' & !'war'.
  if exact_query::text ~ '^''\w+''( & ''\w+'')*$' and cardinality(stems) = (
    select count(*) from public.common_words c where c.word = any (stems)
  ) then
    if cardinality(stems) = 1 then
      select c.in_title, c.elsewhere into in_title, elsewhere
      from public.common_words c where c.word = stems[1];
    else
      select coalesce(array_agg(b.id) filter (where b.is_in_title), '{}'),
        coalesce(array_agg(b.id) filter (where not b.is_in_title), '{}')
      into in_title, elsewhere
      from (
        select found.id, bool_and(found.is_in_title) as is_in_title
        from public.common_words c
        cross join lateral (
          select unnest(c.in_title), true union all select unnest(c.elsewhere), false
        ) as found(id, is_in_title)
        where c.word = any (stems)
        group by found.id
        having count(*) = cardinality(stems)
      ) b;
    end if;
  else
    select coalesce(array_agg(b.book_id) filter (where b.is_in_title), '{}'),
      coalesce(array_agg(b.book_id) filter (where not b.is_in_title), '{}')
    into in_title, elsewhere
    from (
      select s.book_id, ts_filter(s.search_words, '{a}') @@ exact_query as is_in_title
      from public.book_search s
      where s.search_words @@ exact_query
    ) b;
  end if;
  if cardinality(in_title) + cardinality(elsewhere) >= 20 then
    return;
  end if;

  -- "jane austin" becomes "(jane:A | janes:A) & (austin:A | austen:A)". The A means
  -- only titles and names. With subjects too, "harry potter" found war posters.
  select to_tsquery('english'::regconfig, string_agg(
    '(' || array_to_string(w.word || w.others, ':A | ') || ':A)', ' & ' order by w.place
  ))
  into similar_query
  from (
    select s.word, s.place, public.close_words(s.word) as others
    from regexp_split_to_table(words, ' ') with ordinality as s(word, place)
    where to_tsvector('english'::regconfig, s.word) <> ''::tsvector
  ) w
  having bool_or(w.others <> '{}');

  select coalesce(array_agg(b.book_id), '{}') into alike
  from (
    select s.book_id
    from public.book_search s
    where s.search_words @@ similar_query and not s.search_words @@ exact_query
    limit 2000
  ) b;
end;
$$;

-- Search, filter and count, 20 books at a time. Every filter is a list of
-- options, and an empty list means "any". Without words it lists all books.
--
-- The options of a filter are bits. A book passes a filter if it has one of the
-- wanted bits. If nothing is chosen, the wanted bit is one that every book has.
--
-- The counts say how many books each option would give together with the other
-- filters. To get them all in one go, each kind of book gets a number,
-- "failing", with one bit for each filter it does not pass:
--   0 means these books are results.
--   1, 2, 4 ... means only that filter stands in the way, so these books still
--   count for the options of that filter.
create or replace function public.search_catalogue(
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
as $$
#variable_conflict use_column
declare
  has_words constant boolean := btrim(search_catalogue.query) <> '';
  any_language constant boolean := cardinality(search_catalogue.languages) = 0;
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
  result jsonb;
begin
  select * into found from public.find_matches(search_catalogue.query);
  every_match := found.in_title || found.elsewhere || found.alike;

  select case when cardinality(search_catalogue.genres) = 0 then -1
    else coalesce(bit_or(1::bigint << g.number) filter (
      where g.id = any (search_catalogue.genres)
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
      (1, 'lived', search_catalogue.lived),
      (2, 'printed', search_catalogue.printed),
      (3, 'places', search_catalogue.places),
      (4, 'ease', search_catalogue.ease),
      (5, 'extras', case when search_catalogue.with_summary then array['summary'] else '{}' end),
      (6, 'extras', case when search_catalogue.famous then array['famous'] else '{}' end)
    ) as o(filter, name, options)
    left join lateral unnest(o.options) as option on true
    group by o.filter
  ) chosen;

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
      + (not (any_language or k.language = any (search_catalogue.languages)))::integer * 2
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
        and (any_language or r.language = any (search_catalogue.languages))
        and r.traits & wanted[1] <> 0
        and r.traits & wanted[2] <> 0
        and r.traits & wanted[3] <> 0
        and r.traits & wanted[4] <> 0
        and r.traits & wanted[5] <> 0
        and r.traits & wanted[6] <> 0
      order by r.is_similar,
        case when search_catalogue.sort = 'title' then r.title_key end,
        case when search_catalogue.sort = 'author' then nullif(r.author_key, '') end,
        case search_catalogue.sort
          when 'oldest' then r.writer_year when 'newest' then -r.writer_year end,
        case when search_catalogue.sort = 'most-read' then 0
          else r.fit + 0.2 * log(r.popularity + 1) end desc,
        r.popularity desc,
        r.book_id
      limit 20 offset (greatest(search_catalogue.page, 1) - 1) * 20
    ) best
  )
  select jsonb_build_object(
    'total', (
      select coalesce(sum(books), 0) from sums where failing = 0 and is_similar is not null
    ),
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
        'is_similar', t.is_similar
      ) order by t.place), '[]')
      from top t join public.books b on b.id = t.book_id
    )
  ) into result;
  return result;
end;
$$;

revoke execute on function public.find_matches from public;
grant execute on function public.find_matches to anon, authenticated, pipeline;
notify pgrst, 'reload schema';
