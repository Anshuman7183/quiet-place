-- The library has some books more than once: from both sources, in two translations or
-- printed in two years. They stay in the database, and the lists now show one card.

-- ------------------------------------------------------------------ which books

-- Every book that has other editions here. All with the same "work" belong together,
-- and the work is the id of the most read one. Filled anew after each load.
create table public.editions (
  book_id integer primary key references public.books (id) on delete cascade,
  work integer not null,
  place integer not null, -- 1 for the most read one
  -- As in book_filters, so that a search only has to read this small table.
  genres bigint not null,
  traits integer not null,
  language text not null
);
create index editions_work_idx on public.editions (work);
alter table public.editions enable row level security;
grant select on public.editions to anon, authenticated;
grant select, insert, delete, maintain on public.editions to pipeline;
create policy "Anyone can read the editions" on public.editions
  for select to anon, authenticated using (true);
create policy "The pipeline manages the editions" on public.editions
  for all to pipeline using (true) with check (true);

-- Two cards for one book are better than one card for two books. So these must be equal:
--   1. The language.
--   2. All authors. An author is the same person if the last name and both years of
--      life are the same, or else the whole name. Books without a known author are
--      never put together.
--   3. The title, without capitals, accents, signs, "a", "an", "the" and "or". A title
--      also equals the same title with a subtitle, if there is just one such subtitle
--      and it only describes the book: "Emma: A Novel", "Moby Dick; Or, The Whale".
--      "Pee-wee Harris: Fixer" is another book, and so is a volume, a play or a preface.
-- Titles such as "Poems" say too little, and adult books stay alone.
create function public.refresh_editions() returns void
language sql set search_path = '' set work_mem = '64MB'
as $$
  delete from public.editions;
  insert into public.editions
  with people as (
    select p.id, w.words[cardinality(w.words)] as last_name,
      array_to_string(array(select word from unnest(w.words) word order by word), ' ') as name,
      case when not p.years_are_guess then p.birth_year || ' to ' || p.death_year end as years
    from public.people p
    cross join lateral (
      -- As in "words_of", but calling a function for each name takes much longer.
      select array_remove(
        regexp_split_to_array(lower(extensions.unaccent(p.name)), '[^[:alnum:]]+'), ''
      ) as words
    ) w
  ),
  -- Only one source may know the years.
  years_by_name as (
    select name, min(years) as years from people
    group by name having count(distinct years) = 1
  ),
  authors as (
    select c.book_id, string_agg(
      distinct coalesce(p.last_name || ' ' || coalesce(p.years, y.years), p.name), ', '
    ) as names
    from public.book_people c
    join people p on p.id = c.person_id
    left join years_by_name y on y.name = p.name
    where c.role = 'author'
    group by c.book_id
    having bool_and(p.name not in ('', 'anonymous', 'unknown', 'various'))
  ),
  titles as (
    select f.book_id, f.popularity, f.genres, f.traits, f.language, a.names, t.*,
      t.whole <> t.main as has_subtitle,
      t.next_word = any (array[
        'or', 'being', 'a', 'an', 'with', 'wherein', 'rendered', 'translated', 'ou', 'oder', 'un',
        'une', 'ein', 'eine', 'een', 'una', 'um', 'uma', 'roman', 'novela', 'novelle', 'romaani'
      ]) as describes,
      t.whole ~ '\d' or string_to_array(t.whole, ' ') && array[
        -- Volumes and parts, in the languages with the most books.
        'vol', 'vols', 'volume', 'volumes', 'part', 'parts', 'book', 'books', 'number', 'no', 'series',
        'tome', 'tomes', 'partie', 'serie', 'livre', 'band', 'bd', 'teil', 'theil', 'buch', 'heft',
        'deel', 'tomo', 'parte', 'libro', 'osa', 'kotet', 'resz', 'del', 'bind', 'tom', 'fascicule',
        'first', 'second', 'third', 'fourth', 'fifth', 'last',
        'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii',
        -- Only something of the book, or something about it.
        'preface', 'introduction', 'index', 'appendix', 'supplement', 'notes', 'selections',
        'selected', 'extracts', 'abridged', 'complete',
        -- Another book with the same name.
        'play', 'comedy', 'drama', 'farce', 'libretto', 'operetta', 'dramatized', 'dramatised',
        'dramatization', 'novelized', 'novelised', 'essay', 'sequel', 'adapted'
      ] as is_part
    from public.book_filters f
    join authors a on a.book_id = f.book_id
    join public.books b on b.id = f.book_id
    cross join lateral (
      select lower(extensions.unaccent(translate(b.title, ';', ':'))) as title
    ) l
    cross join lateral (select nullif(strpos(l.title, ':'), 0) as cut) c
    cross join lateral (
      select
        btrim(regexp_replace(
          ' ' || regexp_replace(l.title, '[^[:alnum:]]+', ' ', 'g') || ' ',
          ' (a|an|the|or)(?= )', '', 'g'
        )) as whole,
        btrim(regexp_replace(
          ' ' || regexp_replace(left(l.title, c.cut - 1), '[^[:alnum:]]+', ' ', 'g') || ' ',
          ' (a|an|the|or)(?= )', '', 'g'
        )) as before_cut,
        substring(substr(l.title, c.cut + 1) from '[[:alnum:]]+') as next_word
    ) w
    cross join lateral (select w.whole, coalesce(w.before_cut, w.whole) as main, w.next_word) t
    where not f.is_adult and t.main <> all (array[
      '', 'poems', 'poetry', 'poetical works', 'complete poems', 'selected poems', 'works',
      'complete works', 'selected works', 'plays', 'dramatic works', 'letters', 'essays',
      'miscellanies', 'sermons', 'speeches', 'stories', 'short stories', 'tales', 'novels',
      'journal', 'diary', 'poesies', 'oeuvres', 'oeuvres completes', 'theatre', 'contes',
      'lettres', 'gedichte', 'werke', 'samtliche werke', 'gesammelte werke', 'briefe',
      'erzahlungen', 'novellen', 'poesias', 'obras', 'obras completas', 'cuentos', 'poesie',
      'opere', 'novelle', 'lettere', 'opera', 'opera omnia', 'runoja'
    ])
  ),
  -- How many different subtitles the same title has.
  subtitles as (
    select language, names, main, count(distinct whole) as many
    from titles where has_subtitle group by language, names, main
  ),
  groups as (
    select t.*, case
      when s.many = 1 and t.has_subtitle and t.describes and not t.is_part then t.main
      else t.whole end as title
    from titles t
    left join subtitles s using (language, names, main)
  ),
  ranked as (
    select g.*, count(*) over same as many,
      first_value(g.book_id) over (same order by g.popularity desc, g.book_id) as work,
      row_number() over (same order by g.popularity desc, g.book_id) as place
    from groups g
    window same as (partition by g.language, g.names, g.title)
  )
  select book_id, work, place, genres, traits, language from ranked where many > 1
  order by work, place;
$$;
revoke execute on function public.refresh_editions from public;
grant execute on function public.refresh_editions to pipeline;
select public.refresh_editions();
analyze public.editions;

-- 1 for a book without other editions.
create function public.count_editions(book integer) returns integer
language sql stable set search_path = ''
as $$
  select greatest(count(*), 1)::integer from public.editions
  where work = (select e.work from public.editions e where e.book_id = count_editions.book);
$$;

-- ------------------------------------------------------------------ the search

-- The website of today still asks "search_catalogue", so this is a function of its own.
-- It is the same search, only that it shows one edition of each book.
-- Search, filter and count, 20 books at a time. Every filter is a list of
-- options, and an empty list means "any". Without words it lists all books.
--
-- The options of a filter are bits. A book passes a filter if it has one of the
-- wanted bits. If nothing is chosen, the wanted bit is one that every book has.
--
-- Several editions of a book are one result, but each one counts as a book. "spare"
-- says how many of them are not shown.
--
-- The counts say how many books each option would give together with the other
-- filters. To get them all in one go, each kind of book gets a number,
-- "failing", with one bit for each filter it does not pass:
--   0 means these books are results.
--   1, 2, 4 ... means only that filter stands in the way, so these books still
--   count for the options of that filter.
--
-- An adult book is only a result if the words are in its title or a writer's name, or
-- if "adult" is true. Otherwise it fails a filter of its own, so no list, count or
-- similar book shows it. Only the option "adult" says how many there are.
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
    select e.book_id, row_number() over (
      partition by e.work
      order by e.book_id = any (found.alike), e.book_id = any (found.elsewhere), e.place
    ) as place
    from public.editions e
    where (not has_words or e.book_id = any (every_match))
      and e.genres & wanted_genres <> 0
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

revoke execute on function public.count_editions, public.search_books from public;
grant execute on function public.count_editions, public.search_books to anon, authenticated, pipeline;

-- ------------------------------------------------------------------ the other lists

-- Keeps the order, and only the first edition of each book.
create function public.one_edition_each(books integer[], most integer) returns integer[]
language sql stable set search_path = ''
as $$
  select coalesce(array_agg(book_id order by place), '{}')
  from (
    select book_id, place from (
      select distinct on (coalesce(e.work, b.book_id)) b.book_id, b.place
      from unnest(books) with ordinality as b(book_id, place)
      left join public.editions e on e.book_id = b.book_id
      order by coalesce(e.work, b.book_id), b.place
    ) firsts
    order by place limit most
  ) chosen;
$$;

-- Up to 6 books with all these words in the title or the writers, where the last word
-- may be unfinished. The most read ones come first, and adult books never come. The
-- same as before, but one edition of each book.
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
        and not f.is_adult and f.book_id <> all (found)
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

-- What a card shows of these books, in this order, with the authors as in a search.
create or replace function public.list_books(ids integer[]) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id,
    'title', b.title,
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
    'language', b.language,
    'primary_genre', b.primary_genre,
    'editions', public.count_editions(b.id)
  ) order by wanted.place), '[]')
  from unnest(ids[:100]) with ordinality as wanted(book_id, place)
  join public.books b on b.id = wanted.book_id;
$$;

-- The 12 most read books somebody wrote, one edition of each. Without this
-- book, its other editions and adult books.
create or replace function public.more_by(person integer, without integer) returns jsonb
language sql stable set search_path = ''
as $$
  select public.list_books(array(
    select f.book_id
    from public.book_people c join public.book_filters f on f.book_id = c.book_id
    where c.person_id = person and c.role = 'author'
      and not f.is_adult and f.book_id <> without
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

-- All that the page of a book needs before it can show the book, in one answer.
create or replace function public.open_book(wanted integer) returns jsonb
language sql stable set search_path = ''
as $$
  select public.read_book(wanted) || jsonb_build_object(
    'persons', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'role', c.role, 'birth_year', p.birth_year,
        'death_year', p.death_year, 'years_are_guess', p.years_are_guess
      ) order by p.name), '[]')
      from public.book_people c join public.people p on p.id = c.person_id
      where c.book_id = wanted
    ),
    'genre_names', (
      select coalesce(jsonb_object_agg(g.id, g.name), '{}')
      from public.genres g join public.book_filters f on f.book_id = wanted
      where f.genres & (1::bigint << g.number) <> 0
    ),
    -- The others, the most read first.
    'other_editions', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', b.id, 'title', b.title, 'print_year', b.print_year, 'source', b.source,
        'helpers', (
          select coalesce(jsonb_agg(p.name || ' (' || c.role || ')' order by c.role desc, p.name), '[]')
          from public.book_people c join public.people p on p.id = c.person_id
          where c.book_id = b.id and c.role in ('translator', 'editor')
        )
      ) order by other.place), '[]')
      from public.editions this
      join public.editions other on other.work = this.work and other.book_id <> this.book_id
      join public.books b on b.id = other.book_id
      where this.book_id = wanted
    )
  );
$$;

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
    where not f.is_adult
      and not exists (select from public.editions e where e.book_id = f.book_id and e.place > 1)
  ) ranked
  where place <= 40
  group by genre, language, lived;
$$;
select public.refresh_most_read_by_kind();

-- ------------------------------------------------------------------ surprise me

-- One of the 1,000 most read books, another one each time. Never an adult book.
create function public.surprise() returns integer
language sql volatile set search_path = ''
as $$
  select book_id from (
    select m.book_id from public.most_read_books m
    where not exists (select from public.editions e where e.book_id = m.book_id and e.place > 1)
    order by m.popularity desc, m.book_id
    limit 1000
  ) popular
  order by random() limit 1;
$$;

revoke execute on function public.one_edition_each, public.surprise from public;
grant execute on function public.one_edition_each, public.surprise
  to anon, authenticated, pipeline;
notify pgrst, 'reload schema';
