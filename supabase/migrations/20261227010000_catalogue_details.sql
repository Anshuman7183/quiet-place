-- What the real catalogue files taught us, and a login for the pipeline.

-- Gutenberg numbers its people, so use that number instead of our own. Two
-- different people can share a name and have no dates, so names are not unique.
alter table public.people alter column id drop identity;
alter table public.people drop constraint people_name_birth_year_death_year_key;
-- "Lewis Carroll" is for display. "Carroll, Lewis" is Gutenberg's own spelling.
alter table public.people add column original_name text not null;

-- Gutenberg's own title, kept only when we changed something for display.
alter table public.books add column original_title text;
alter table public.books add constraint books_summary_source_check
  check (summary_source in ('gutenberg', 'gutenberg_automatic'));

-- A contributor wrote another part, such as an introduction. That counts for
-- copyright. "other" is for illustrators, publishers and printers.
alter table public.book_people drop constraint book_people_role_check;
alter table public.book_people add constraint book_people_role_check
  check (role in ('author', 'translator', 'editor', 'contributor', 'other'));

-- The pipeline signs in as this role. It can change catalogue rows and nothing
-- else: no other tables, no table changes, no user data later on.
-- It cannot sign in until the owner gives it a password in the dashboard:
--   alter role pipeline with login password '...';
create role pipeline nologin;
grant usage on schema public, extensions to pipeline;
grant select, insert, update, delete on
  public.people, public.genres, public.books,
  public.book_people, public.book_genres
  to pipeline;
grant select, insert, update on public.pipeline_runs to pipeline;

create policy "The pipeline manages people" on public.people
  for all to pipeline using (true) with check (true);
create policy "The pipeline manages genres" on public.genres
  for all to pipeline using (true) with check (true);
create policy "The pipeline manages books" on public.books
  for all to pipeline using (true) with check (true);
create policy "The pipeline manages book people" on public.book_people
  for all to pipeline using (true) with check (true);
create policy "The pipeline manages book genres" on public.book_genres
  for all to pipeline using (true) with check (true);
create policy "The pipeline records its runs" on public.pipeline_runs
  for all to pipeline using (true) with check (true);
