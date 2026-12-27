-- Catalogue tables. Everyone can read them, except pipeline_runs.
-- Only the pipeline can write. User tables come in a later migration.

create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Some Supabase projects give the public roles full access to every new table.
-- Turn that off, so each table below has to say who may use it.
alter default privileges in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public
  revoke all on sequences from anon, authenticated, service_role;

create table public.people (
  id bigint generated always as identity primary key,
  name text not null,
  birth_year smallint, -- negative years are BC
  death_year smallint,
  unique nulls not distinct (name, birth_year, death_year)
);

create table public.genres (
  id text primary key, -- short name used in links, such as 'science-fiction'
  name text not null unique
);

create table public.books (
  id integer primary key check (id > 0), -- the Project Gutenberg number
  title text not null,
  language text not null,
  release_date date,
  rights text not null,
  summary text,
  summary_source text,
  reading_ease real,
  word_count integer check (word_count >= 0),
  popularity integer not null default 0 check (popularity >= 0),
  primary_genre text references public.genres (id),
  host_status text not null default 'link_only'
    check (host_status in ('readable', 'eligible', 'link_only')),
  host_reason text not null,
  content_revision text, -- version of the book file on Hugging Face
  search_text text not null default '', -- title, authors and subjects
  embedding extensions.halfvec(384),
  -- A summary must always say where it came from.
  check (summary is null or summary_source is not null),
  -- A readable book must have a book file.
  check (host_status <> 'readable' or content_revision is not null)
);

create table public.book_people (
  book_id integer not null references public.books (id) on delete cascade,
  person_id bigint not null references public.people (id) on delete cascade,
  role text not null check (role in ('author', 'translator', 'editor', 'other')),
  primary key (book_id, person_id, role)
);

create table public.book_genres (
  book_id integer not null references public.books (id) on delete cascade,
  genre_id text not null references public.genres (id) on delete cascade,
  primary key (book_id, genre_id)
);

create table public.pipeline_runs (
  id bigint generated always as identity primary key,
  name text not null,
  status text not null default 'running'
    check (status in ('running', 'succeeded', 'failed')),
  counts jsonb not null default '{}',
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

-- The embedding index comes with the embeddings, because it is faster to
-- build once the rows are loaded.
create index books_search_text_idx on public.books
  using gin (search_text extensions.gin_trgm_ops);
create index books_popularity_idx on public.books (popularity desc);
create index books_primary_genre_idx on public.books (primary_genre);
create index book_people_person_idx on public.book_people (person_id);
create index book_genres_genre_idx on public.book_genres (genre_id);

alter table public.people enable row level security;
alter table public.genres enable row level security;
alter table public.books enable row level security;
alter table public.book_people enable row level security;
alter table public.book_genres enable row level security;
alter table public.pipeline_runs enable row level security;

-- Reading: a grant opens the table, and a policy opens its rows.
grant select on
  public.people, public.genres, public.books,
  public.book_people, public.book_genres
  to anon, authenticated;

create policy "Anyone can read people" on public.people
  for select to anon, authenticated using (true);
create policy "Anyone can read genres" on public.genres
  for select to anon, authenticated using (true);
create policy "Anyone can read books" on public.books
  for select to anon, authenticated using (true);
create policy "Anyone can read book people" on public.book_people
  for select to anon, authenticated using (true);
create policy "Anyone can read book genres" on public.book_genres
  for select to anon, authenticated using (true);

-- Writing: only the pipeline, which signs in with the secret key
-- (service_role). pipeline_runs has no policy, so the public sees nothing.
grant select, insert, update, delete on
  public.people, public.genres, public.books,
  public.book_people, public.book_genres, public.pipeline_runs
  to service_role;
