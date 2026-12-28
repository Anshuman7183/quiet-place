-- Stage 2B: room for a second source, Open Library, and small tables for
-- searching and filtering, so that three times the books fit in the free 500 MB.

-- ------------------------------------------------------------------ genres

-- Each genre has a number, and a book keeps its genres as the bits of one
-- integer. That replaces a table with a row for every book and genre.
alter table public.genres add column number smallint unique check (number between 0 and 62);
update public.genres g set number = n.number
from (values
  ('other', 0), ('drama', 2), ('poetry', 3), ('children', 4), ('horror-and-gothic', 5),
  ('mystery-and-crime', 6), ('science-fiction-and-fantasy', 7), ('myths-and-folk-tales', 8),
  ('adventure', 9), ('romance', 10), ('biography', 23), ('travel', 24), ('religion', 25),
  ('philosophy', 26), ('arts-and-music', 27), ('science-and-nature', 28), ('india-and-asia', 29),
  ('history', 30), ('society-and-everyday-life', 31), ('essays-and-magazines', 32),
  ('classics', 34), ('novels-and-stories', 35)
) as n(id, number)
where g.id = n.id;
alter table public.genres alter column number set not null;

-- ------------------------------------------------------------------ filters

-- One short row for each book with everything that filters and sorting need.
-- Download counts change every week, so they are here and not in "books".
create table public.book_filters (
  genres bigint not null, -- bit 3 is set if the book has genre number 3
  book_id integer primary key references public.books (id) on delete cascade,
  popularity integer not null check (popularity >= 0), -- readers in 30 days
  writer_year smallint, -- the year the first author was 40, or died if younger
  print_year smallint, -- only known for books from Open Library
  reading_ease smallint, -- only known for books from Gutenberg
  has_summary boolean not null,
  is_famous boolean not null default false,
  is_readable boolean not null default false,
  language text not null,
  title_key text collate "C" not null default '', -- the first letters, for sorting
  author_key text collate "C" not null default ''
);
insert into public.book_filters
  (genres, book_id, popularity, reading_ease, has_summary, is_readable, language)
  select
    coalesce((
      select bit_or(1::bigint << g.number)
      from public.book_genres bg join public.genres g on g.id = bg.genre_id
      where bg.book_id = b.id
    ), 0),
    b.id, p.popularity, b.reading_ease, b.summary is not null, b.host_status = 'readable', b.language
  from public.books b join public.book_popularity p on p.book_id = b.id;
drop table public.book_genres, public.book_popularity;

alter table public.book_filters enable row level security;
grant select on public.book_filters to anon, authenticated;
grant select, insert, update, delete on public.book_filters to pipeline;
create policy "Anyone can read the filters" on public.book_filters
  for select to anon, authenticated using (true);
create policy "The pipeline manages the filters" on public.book_filters
  for all to pipeline using (true) with check (true);

-- ------------------------------------------------------------------ search words

-- The pipeline now writes the search table itself, so the texts it is made from
-- are no longer stored twice.
drop trigger copy_to_book_search on public.books;
drop function public.copy_to_book_search();
drop index public.book_search_text_idx;
alter table public.book_search
  drop column language, drop column host_status, drop column search_text;
cluster public.book_search using book_search_pkey; -- gives the freed space back

-- Small letters without accents. Used for the stored words and for searches.
create function public.plain(words text) returns text
language sql stable set search_path = ''
as $$ select lower(extensions.unaccent(words)) $$;

create extension if not exists fuzzystrmatch with schema extensions;

-- Every word in a title or a name that at least 3 books share. A search with a
-- spelling mistake is corrected with the words in this list.
create table public.known_words (
  word text collate "C" primary key,
  books integer not null
);
alter table public.known_words enable row level security;
grant select on public.known_words to anon, authenticated;
grant select, insert, update, delete on public.known_words to pipeline;
create policy "Anyone can read the words" on public.known_words
  for select to anon, authenticated using (true);
create policy "The pipeline manages the words" on public.known_words
  for all to pipeline using (true) with check (true);

-- The pipeline calls this after each load.
create function public.refresh_known_words() returns void
language sql set search_path = ''
as $$
  with found as (
    select w.word, count(distinct b.id)::integer as books
    from public.books b
    cross join lateral regexp_split_to_table(
      public.plain(b.title || ' ' || coalesce((
        select string_agg(p.name, ' ')
        from public.book_people bp join public.people p on p.id = bp.person_id
        where bp.book_id = b.id and bp.role in ('author', 'translator', 'editor')
      ), '')),
      '[^[:alnum:]]+'
    ) as w(word)
    where length(w.word) between 4 and 40
    group by w.word
    having count(distinct b.id) >= 3
  ),
  gone as (
    delete from public.known_words k
    where not exists (select from found f where f.word = k.word)
  )
  insert into public.known_words as old select word, books from found
  on conflict (word) do update set books = excluded.books where old.books <> excluded.books;
$$;
revoke execute on function public.refresh_known_words from public;
grant execute on function public.refresh_known_words to pipeline;

-- ------------------------------------------------------------------ books

-- The id says where a book comes from. Below one billion it is Gutenberg's
-- number. From one billion it is Open Library's work number plus one billion:
-- OL45804W is 1000045804. So the two can never clash, and no old id changes.
drop index public.books_primary_genre_idx;
alter table public.books
  drop column search_text,
  drop column search_subjects,
  add column source text not null generated always as (
    case when id < 1000000000 then 'gutenberg' else 'open_library' end
  ) stored,
  add column source_id text not null generated always as (
    case when id < 1000000000 then id::text else 'OL' || (id - 1000000000) || 'W' end
  ) stored,
  add column scan_id text, -- the scanned book at archive.org/details/...
  add column print_year smallint, -- when the scanned copy was printed
  add column subjects text, -- shown when a book has no summary
  alter column rights drop not null,
  alter column host_reason drop not null,
  drop constraint books_summary_source_check,
  add constraint books_summary_source_check
    check (summary_source in ('gutenberg', 'gutenberg_automatic', 'open_library')),
  -- Gutenberg's books say why we may host them or not. Open Library's books are
  -- always links to a scan, and the print year is the reason they are free.
  add constraint books_gutenberg_check
    check (source <> 'gutenberg' or (rights is not null and host_reason is not null)),
  add constraint books_open_library_check
    check (source <> 'open_library'
      or (host_status = 'link_only' and scan_id is not null and print_year is not null));

-- Null if it is the same as the name. Open Library has only one spelling.
alter table public.people alter column original_name drop not null;

select public.refresh_known_words();
analyze public.books, public.book_filters, public.book_search, public.known_words;

-- ------------------------------------------------------------------ the search

-- Words that are nearly the same as the given one: one letter is different,
-- missing or extra, or two letters are swapped. From 8 letters on, two such
-- mistakes. The first letter must be right. That finds "austen" for "austin",
-- but not "hobbes" for "hobbit".
create function public.close_words(wanted text) returns text[]
language sql stable set search_path = ''
as $$
  select coalesce(array_agg(near.word), '{}')
  from (
    select k.word, extensions.levenshtein_less_equal(k.word, wanted, 2) as mistakes
    from public.known_words k
    where length(wanted) between 4 and 40
      and k.word >= left(wanted, 1) and k.word < left(wanted, 1) || U&'\+10FFFF'
      and abs(length(k.word) - length(wanted)) <= 2
      and k.word <> wanted
  ) near
  where near.mistakes <= case when length(wanted) >= 8 then 2 else 1 end
    or (
      near.mistakes = 2 and length(near.word) = length(wanted)
      and (select array_agg(c order by c) from string_to_table(near.word, null) c)
        = (select array_agg(c order by c) from string_to_table(wanted, null) c)
    );
$$;

-- Every book that fits the words.
-- 1. Books with all words in the title, the names or the subjects. Word endings
--    may differ. Books with the words in the title or the names fit best.
-- 2. With fewer than 20 of those, also books with nearly the same words. They
--    are marked, so that the site never shows them as if they matched.
-- 3. If the search has only common words, such as "the", books with exactly
--    that title.
create function public.find_matches(query text)
returns table (book_id integer, fit real, is_similar boolean)
language plpgsql stable rows 5000 set search_path = ''
as $$
declare
  wanted text := left(public.plain(btrim(query)), 100);
  exact_query tsquery := websearch_to_tsquery('english'::regconfig, wanted);
  -- Only letters and digits: "--of the!" becomes "of the".
  words text := btrim(regexp_replace(wanted, '[^[:alnum:]]+', ' ', 'g'));
  similar_query tsquery;
  found_books integer;
begin
  if length(words) < 2 then
    return;
  end if;

  -- True if there is no word to look up: "of the", or "-holmes", which asks for
  -- every book without that word.
  if querytree(exact_query) in ('', 'T') then
    return query
      select b.id, 1::real, false
      from public.books b
      -- The same condition as the index books_common_title_idx, so that it is used.
      where to_tsvector('english'::regconfig, b.title) = ''::tsvector
        and btrim(regexp_replace(lower(b.title), '[^[:alnum:]]+', ' ', 'g')) = words;
    return;
  end if;

  return query
    select s.book_id,
      (case when ts_filter(s.search_words, '{a}') @@ exact_query then 1 else 0.5 end)::real,
      false
    from public.book_search s
    where s.search_words @@ exact_query;
  get diagnostics found_books = row_count;
  if found_books >= 20 then
    return;
  end if;

  -- "jane austin" becomes "(jane | janes) & (austin | austen)".
  select to_tsquery('english'::regconfig, string_agg(
    '(' || array_to_string(w.word || w.others, ' | ') || ')', ' & ' order by w.place
  ))
  into similar_query
  from (
    select s.word, s.place, public.close_words(s.word) as others
    from regexp_split_to_table(words, ' ') with ordinality as s(word, place)
    where to_tsvector('english'::regconfig, s.word) <> ''::tsvector
  ) w
  having bool_or(w.others <> '{}');

  return query
    select s.book_id,
      (case when ts_filter(s.search_words, '{a}') @@ similar_query then 1 else 0.5 end)::real,
      true
    from public.book_search s
    where s.search_words @@ similar_query and not s.search_words @@ exact_query
    limit 2000;
end;
$$;

-- Search, filter and count, 20 books at a time. Every filter is a list of
-- options, and an empty list means "any". Without words it lists all books.
--
-- The counts say how many books each option would give together with the other
-- filters. To get them all in one go, each book gets a number, "failing", with
-- one bit for each filter it does not pass:
--   0 means the book is a result.
--   1, 2, 4 ... means only that filter stands in the way, so the book still
--   counts for the options of that filter.
create function public.search_catalogue(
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
as $$
#variable_conflict use_column
declare
  has_words constant boolean := btrim(search_catalogue.query) <> '';
  lived_names constant text[] :=
    array['before-500', '500-1500', '1500-1700', '1700s', '1800s', '1900s'];
  printed_names constant text[] :=
    array['before-1600', '1600s', '1700s', '1800-1850', '1850-1900', 'after-1900'];
  ease_names constant text[] := array['hard', 'medium', 'easy'];
  wanted_genres constant bigint := (
    select coalesce(bit_or(1::bigint << g.number), 0)
    from public.genres g where g.id = any (search_catalogue.genres)
  );
  result jsonb;
begin
  with matches as (
    select * from public.find_matches(search_catalogue.query) where has_words
  ),
  chosen as (
    select f.*, m.fit, m.is_similar
    from matches m join public.book_filters f on f.book_id = m.book_id
    union all
    select f.*, 1, false from public.book_filters f where not has_words
  ),
  sorted_into as (
    select c.*,
      1 + width_bucket(c.writer_year::integer, array[500, 1500, 1700, 1800, 1900]) as lived_part,
      1 + width_bucket(c.print_year::integer, array[1600, 1700, 1800, 1850, 1900]) as printed_part,
      1 + width_bucket(c.reading_ease::integer, array[50, 70]) as ease_part,
      c.book_id < 1000000000 as is_gutenberg
    from chosen c
  ),
  checked as materialized (
    select s.*,
      case when cardinality(search_catalogue.genres) = 0
        or s.genres & wanted_genres <> 0 then 0 else 1 end
      + case when cardinality(search_catalogue.languages) = 0
        or s.language = any (search_catalogue.languages) then 0 else 2 end
      + case when cardinality(search_catalogue.lived) = 0
        or lived_names[s.lived_part] = any (search_catalogue.lived) then 0 else 4 end
      + case when cardinality(search_catalogue.printed) = 0
        or printed_names[s.printed_part] = any (search_catalogue.printed) then 0 else 8 end
      + case when cardinality(search_catalogue.places) = 0
        or s.is_readable and 'quiet-place' = any (search_catalogue.places)
        or s.is_gutenberg and 'gutenberg' = any (search_catalogue.places)
        or not s.is_gutenberg and 'archive' = any (search_catalogue.places) then 0 else 16 end
      + case when cardinality(search_catalogue.ease) = 0
        or ease_names[s.ease_part] = any (search_catalogue.ease) then 0 else 32 end
      + case when not search_catalogue.with_summary or s.has_summary then 0 else 64 end
      + case when not search_catalogue.famous or s.is_famous then 0 else 128 end
      as failing
    from sorted_into s
  ),
  -- Many books are alike in all of this, so count each kind once.
  kinds as materialized (
    select genres, language, lived_part, printed_part, ease_part, is_gutenberg, is_readable,
      has_summary, is_famous, failing, is_similar, count(*) as books
    from checked
    where failing in (0, 1, 2, 4, 8, 16, 32, 64, 128)
    group by 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11
  ),
  counts(filter, option, books) as (
    select 'genres', g.id, sum(k.books)
    from (
      select genres, sum(books) as books from kinds where failing in (0, 1) group by genres
    ) k
    join public.genres g on k.genres & (1::bigint << g.number) <> 0
    group by g.id
    union all
    select 'languages', language, sum(books) from kinds where failing in (0, 2) group by language
    union all
    select 'lived', lived_names[lived_part], sum(books)
    from kinds where failing in (0, 4) and lived_part is not null group by lived_part
    union all
    select 'printed', printed_names[printed_part], sum(books)
    from kinds where failing in (0, 8) and printed_part is not null group by printed_part
    union all
    select 'places', case when is_gutenberg then 'gutenberg' else 'archive' end, sum(books)
    from kinds where failing in (0, 16) group by is_gutenberg
    union all
    select 'places', 'quiet-place', sum(books) from kinds where failing in (0, 16) and is_readable
    union all
    select 'ease', ease_names[ease_part], sum(books)
    from kinds where failing in (0, 32) and ease_part is not null group by ease_part
    union all
    select 'extras', 'summary', sum(books) from kinds where failing in (0, 64) and has_summary
    union all
    select 'extras', 'famous', sum(books) from kinds where failing in (0, 128) and is_famous
  ),
  top as (
    select c.book_id, c.popularity, c.is_similar, row_number() over (
      order by c.is_similar,
        case when search_catalogue.sort = 'title' then c.title_key end,
        case when search_catalogue.sort = 'author' then nullif(c.author_key, '') end,
        case search_catalogue.sort
          when 'oldest' then c.writer_year when 'newest' then -c.writer_year end,
        case when search_catalogue.sort = 'most-read' then 0
          else c.fit + 0.2 * log(c.popularity + 1) end desc,
        c.popularity desc,
        c.book_id
    ) as place
    from checked c
    where c.failing = 0
    order by place
    limit 20 offset (greatest(search_catalogue.page, 1) - 1) * 20
  )
  select jsonb_build_object(
    'total', (select coalesce(sum(books), 0) from kinds where failing = 0),
    'similar', (select coalesce(sum(books), 0) from kinds where failing = 0 and is_similar),
    'counts', (
      select coalesce(jsonb_object_agg(by_filter.filter, by_filter.options), '{}')
      from (
        select filter, jsonb_object_agg(option, books) as options
        from counts where books > 0 group by filter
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

-- Everything the page of one book shows. Null if there is no such book.
create function public.read_book(wanted integer) returns jsonb
language sql stable set search_path = ''
as $$
  select to_jsonb(b) - 'embedding' || jsonb_build_object(
    'popularity', f.popularity,
    'is_famous', f.is_famous,
    'genres', (
      select coalesce(jsonb_agg(g.id order by g.id <> b.primary_genre, g.name), '[]')
      from public.genres g where f.genres & (1::bigint << g.number) <> 0
    ),
    'people', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', p.name, 'role', bp.role, 'birth_year', p.birth_year, 'death_year', p.death_year
      ) order by bp.role, p.name), '[]')
      from public.book_people bp join public.people p on p.id = bp.person_id
      where bp.book_id = b.id
    )
  )
  from public.books b join public.book_filters f on f.book_id = b.id
  where b.id = wanted;
$$;

-- The page that is live until this stage is merged still calls search_books.
create or replace function public.search_books(
  query text,
  in_language text default null,
  in_genre text default null,
  only_readable boolean default false,
  page integer default 1
)
returns table (
  id integer,
  title text,
  authors text[],
  language text,
  primary_genre text,
  host_status text,
  popularity integer
)
language sql stable set search_path = '' reset pg_trgm.word_similarity_threshold
as $$
  select b.id, b.title, b.authors, b.language, b.primary_genre, b.host_status, b.popularity
  from jsonb_to_recordset(public.search_catalogue(
    query => search_books.query,
    genres => array_remove(array[in_genre], null),
    languages => array_remove(array[in_language], null),
    places => array[case when only_readable then 'quiet-place' else 'gutenberg' end],
    page => search_books.page
  ) -> 'books') as b(
    id integer, title text, authors text[], language text,
    primary_genre text, host_status text, popularity integer
  )
  where length(btrim(search_books.query)) >= 2;
$$;

revoke execute on function
  public.plain, public.close_words, public.find_matches, public.search_catalogue, public.read_book
  from public;
grant execute on function
  public.plain, public.close_words, public.find_matches, public.search_catalogue, public.read_book
  to anon, authenticated;
grant execute on function public.plain to pipeline;
