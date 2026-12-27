-- Keyword search, popularity, and the counts shown on the catalogue page.

create extension if not exists unaccent with schema extensions;

-- The pipeline fills these with small letters and no accents.
comment on column public.books.search_text is 'Title and the people who wrote it';
alter table public.books add column search_subjects text not null default '';
-- Word lists for exact search. "A" marks title and people, "C" marks subjects.
alter table public.books add column search_words tsvector
  generated always as (
    setweight(to_tsvector('english'::regconfig, search_text), 'A') ||
    setweight(to_tsvector('english'::regconfig, search_subjects), 'C')
  ) stored;
create index books_search_words_idx on public.books using gin (search_words);

-- Download counts change for almost every book, every week. Postgres writes a
-- new copy of a row when any part of it changes, so with the count inside
-- "books" the database grew from 213 to 351 MB after one weekly update.
drop index public.books_popularity_idx;
alter table public.books drop column popularity;
create table public.book_popularity (
  book_id integer primary key references public.books (id) on delete cascade,
  popularity integer not null check (popularity >= 0) -- downloads in 30 days
);
create index book_popularity_idx on public.book_popularity (popularity desc);
alter table public.book_popularity enable row level security;
grant select on public.book_popularity to anon, authenticated;
grant select, insert, update, delete on public.book_popularity to pipeline;
create policy "Anyone can read popularity" on public.book_popularity
  for select to anon, authenticated using (true);
create policy "The pipeline manages popularity" on public.book_popularity
  for all to pipeline using (true) with check (true);

-- One row with every count, written by the pipeline after each load. Counting
-- 78,000 books on each page view would be slow.
create table public.catalogue_stats (
  only_row boolean primary key default true check (only_row),
  counts jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.catalogue_stats enable row level security;
grant select on public.catalogue_stats to anon, authenticated;
grant select, insert, update on public.catalogue_stats to pipeline;
create policy "Anyone can read the counts" on public.catalogue_stats
  for select to anon, authenticated using (true);
create policy "The pipeline writes the counts" on public.catalogue_stats
  for all to pipeline using (true) with check (true);

-- Search by title, author and subject, 20 books at a time.
--
-- 1. Find books that contain every word (word endings may differ).
-- 2. If that gives fewer than 20, also find titles and names that look similar,
--    which catches spelling mistakes.
-- 3. Sort by how well a book matches, with a small bonus for popular books.
create function public.search_books(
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
  use_similar boolean;
begin
  if length(wanted) < 2 then
    return;
  end if;

  select count(*) < 20 into use_similar
  from (select from public.books b where b.search_words @@ exact_query limit 20) enough;

  return query
  with matches as (
    select b.id,
      case when ts_filter(b.search_words, '{a}') @@ exact_query then 1.0 else 0.5 end as fit
    from public.books b
    where b.search_words @@ exact_query
    union all
    select b.id, extensions.word_similarity(wanted, b.search_text)
    from public.books b
    where use_similar and b.search_text operator(extensions.%>) wanted
  ),
  best as (
    select m.id, max(m.fit) as fit from matches m group by m.id
  ),
  top as (
    select b.id, b.title, b.language, b.primary_genre, b.host_status, p.popularity,
      best.fit + 0.2 * log(p.popularity + 1) as score
    from best
    join public.books b on b.id = best.id
    join public.book_popularity p on p.book_id = best.id
    where (in_language is null or b.language = in_language)
      and (not only_readable or b.host_status = 'readable')
      and (in_genre is null or exists (
        select from public.book_genres g where g.book_id = b.id and g.genre_id = in_genre
      ))
    order by score desc, b.id
    limit 20 offset (greatest(page, 1) - 1) * 20
  )
  select t.id, t.title,
    -- The authors. A book without one shows its editors or its translators.
    array(
      select case bp.role when 'author' then p.name else p.name || ' (' || bp.role || ')' end
      from public.book_people bp
      join public.people p on p.id = bp.person_id
      where bp.book_id = t.id and bp.role = (
        select min(first.role) from public.book_people first -- in ABC order
        where first.book_id = t.id and first.role in ('author', 'translator', 'editor')
      )
      order by p.name
    ),
    t.language, t.primary_genre, t.host_status, t.popularity
  from top t
  order by t.score desc, t.id;
end;
$$;

revoke execute on function public.search_books from public;
grant execute on function public.search_books to anon, authenticated;
