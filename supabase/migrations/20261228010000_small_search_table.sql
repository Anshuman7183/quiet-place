-- Fix: searches with many matches, such as "history" or "tion", took over 3
-- seconds and failed. Each match was read from "books", whose rows are large and
-- do not all fit in memory, so most of that time went on reading from disk.

-- Only what a search needs: 29 MB instead of 145 MB.
create table public.book_search (
  book_id integer primary key references public.books (id) on delete cascade,
  language text not null,
  host_status text not null,
  search_text text not null, -- title and the people who wrote it
  search_words tsvector not null -- "A" marks title and people, "C" marks subjects
);
alter table public.book_search enable row level security;
grant select on public.book_search to anon, authenticated;
grant select, insert, update, delete on public.book_search to pipeline;
create policy "Anyone can read the search table" on public.book_search
  for select to anon, authenticated using (true);
create policy "The pipeline manages the search table" on public.book_search
  for all to pipeline using (true) with check (true);

-- Copies each new or changed book, so the pipeline only has to write "books".
create function public.copy_to_book_search() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.book_search as old
  values (
    new.id, new.language, new.host_status, new.search_text,
    setweight(to_tsvector('english'::regconfig, new.search_text), 'A') ||
    setweight(to_tsvector('english'::regconfig, new.search_subjects), 'C')
  )
  on conflict (book_id) do update set
    (language, host_status, search_text, search_words) =
    (excluded.language, excluded.host_status, excluded.search_text, excluded.search_words);
  return null;
end;
$$;
create trigger copy_to_book_search after insert or update on public.books
  for each row execute function public.copy_to_book_search();

-- Move the word lists and both search indexes from "books" to the new table.
insert into public.book_search
  select id, language, host_status, search_text, search_words from public.books;
drop index public.books_search_text_idx;
alter table public.books drop column search_words; -- its index goes with it
create index book_search_text_idx on public.book_search
  using gin (search_text extensions.gin_trgm_ops);
create index book_search_words_idx on public.book_search using gin (search_words);
analyze public.book_search;

-- Loads pg_trgm. Without it, Postgres does not know the spelling setting that
-- the function below changes, and refuses it.
select extensions.show_limit();

-- Search by title, author and subject, 20 books at a time.
--
-- 1. Find books that contain every word (word endings may differ).
-- 2. If that gives fewer than 20, also find titles and names that look similar,
--    which catches spelling mistakes. Common words are left out of this step. It
--    needs a word of at least 4 letters and stops after 5,000 books.
-- 3. If the search has only common words, find books with exactly that title.
-- 4. Sort by how well a book matches, with a small bonus for popular books.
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
language plpgsql
stable
set search_path = ''
set pg_trgm.word_similarity_threshold = 0.5
as $$
declare
  wanted text := left(lower(extensions.unaccent(btrim(query))), 100);
  exact_query tsquery := websearch_to_tsquery('english'::regconfig, wanted);
  -- Only letters and digits: "--of the!" becomes "of the".
  words text := btrim(regexp_replace(wanted, '[^[:alnum:]]+', ' ', 'g'));
  -- True if the exact search has no word to look up: "of the", or "-holmes",
  -- which asks for every book without that word.
  only_common boolean := querytree(exact_query) in ('', 'T');
  rare_words text;
  use_similar boolean := false;
begin
  if length(wanted) < 2 or words = '' then
    return;
  end if;

  if not only_common then
    select string_agg(w.word, ' ' order by w.place) into rare_words
    from regexp_split_to_table(words, ' ') with ordinality as w(word, place)
    where to_tsvector('english'::regconfig, w.word) <> ''::tsvector;

    if rare_words ~ '[[:alpha:]]{4}' then
      select count(*) < 20 into use_similar
      from (
        select from public.book_search s where s.search_words @@ exact_query limit 20
      ) enough;
    end if;
  end if;

  return query
  with matches as (
    select s.book_id, s.language, s.host_status,
      case when ts_filter(s.search_words, '{a}') @@ exact_query then 1.0 else 0.5 end as fit
    from public.book_search s
    where not only_common and s.search_words @@ exact_query
    union all
    (
      select s.book_id, s.language, s.host_status,
        extensions.word_similarity(rare_words, s.search_text)
      from public.book_search s
      where use_similar and s.search_text operator(extensions.%>) rare_words
      limit 5000
    )
    union all
    select b.id, b.language, b.host_status, 1.0
    from public.books b
    where only_common
      -- The same condition as the index books_common_title_idx, so that it is used.
      and to_tsvector('english'::regconfig, b.title) = ''::tsvector
      and btrim(regexp_replace(lower(b.title), '[^[:alnum:]]+', ' ', 'g')) = words
  ),
  best as (
    select m.book_id, m.language, m.host_status, max(m.fit) as fit
    from matches m
    group by m.book_id, m.language, m.host_status
  ),
  top as (
    select best.book_id, p.popularity, best.fit + 0.2 * log(p.popularity + 1) as score
    from best
    join public.book_popularity p on p.book_id = best.book_id
    where (in_language is null or best.language = in_language)
      and (not only_readable or best.host_status = 'readable')
      and (in_genre is null or exists (
        select from public.book_genres g
        where g.book_id = best.book_id and g.genre_id = in_genre
      ))
    order by score desc, best.book_id
    limit 20 offset (greatest(page, 1) - 1) * 20
  )
  select b.id, b.title,
    -- The authors. A book without one shows its editors or its translators.
    array(
      select case bp.role when 'author' then p.name else p.name || ' (' || bp.role || ')' end
      from public.book_people bp
      join public.people p on p.id = bp.person_id
      where bp.book_id = b.id and bp.role = (
        select min(first.role) from public.book_people first -- in ABC order
        where first.book_id = b.id and first.role in ('author', 'translator', 'editor')
      )
      order by p.name
    ),
    b.language, b.primary_genre, b.host_status, t.popularity
  from top t
  join public.books b on b.id = t.book_id
  order by t.score desc, b.id;
end;
$$;
