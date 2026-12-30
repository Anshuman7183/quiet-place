-- CI only: proves who is on the line of years, with invented people.
-- Any failed assert stops psql with an error.
begin;
insert into public.genres values ('fiction', 'Fiction', 1);
create temporary table sample as select * from (values
  (1, 'Plautia', -40, 20, false, 'author', 100, false),
  (2, 'Anna', 1800, 1870, false, 'author', 900, false),
  (3, 'Anna', 1800, 1870, false, 'author', 950, false), -- her entry from the other source
  (4, 'Bertha', 1850, 1900, false, 'author', 500, false),
  (5, 'A guess', 1650, 1700, true, 'author', 990, false),
  (10, 'Anna', 1800, 1870, true, 'author', 10, false), -- one certain entry is enough
  (6, 'No year of death', 1850, null, false, 'author', 990, false),
  (7, 'A translator', 1850, 1900, false, 'translator', 990, false),
  (8, 'Too old', 1700, 1890, false, 'author', 990, false),
  (9, 'Only an adult book', 1850, 1900, false, 'author', 990, true)
) as s(id, name, birth, death, guess, role, popularity, adult);
insert into public.people (id, name, original_name, birth_year, death_year, years_are_guess)
  overriding system value
  select id, name, id::text, birth, death, guess from sample;
insert into public.books (id, title, language, rights, host_reason, primary_genre)
  select id, 'Book ' || id, 'en', 'Test', 'Test', 'fiction' from sample;
insert into public.book_people select id, id, role from sample;
insert into public.book_filters (genres, book_id, popularity, has_summary, language, is_adult)
  select 2, id, popularity, false, 'en', adult from sample;
select public.refresh_writers();

do $$
declare
  found jsonb := public.writers_alive(1860);
begin
  assert found -> 'total' = '2', 'wrong number of writers: ' || found::text;
  assert jsonb_path_query_array(found, '$.writers[*].name') = '["Anna", "Bertha"]',
    'the most read writer is not first';
  assert found -> 'writers' -> 0 @> '{"id": 3, "books": 3, "about": false, "book": {"id": 3, "genre": "fiction"}}',
    'a writer from both sources is not one writer with the most read book';
  assert public.writers_alive(1870) -> 'total' = '2', 'the last year of a life is missing';
  assert public.writers_alive(1871) -> 'total' = '1', 'somebody lives on after the last year';
  assert public.writers_alive(-1) -> 'writers' -> 0 ->> 'name' = 'Plautia', 'BC years do not work';
  assert public.writers_alive() -> 'total' = '4', 'without a year, everybody must come';
  assert public.writers_alive(1860, 2, 1) -> 'writers' -> 0 ->> 'name' = 'Bertha', 'no second page';
  assert public.writers_alive(1660) -> 'writers' -> 0 @> '{"name": "A guess", "about": true}',
    'a writer with uncertain years is missing, or looks certain';
  assert public.writers_alive(1500) = '{"total": 0, "writers": []}', 'an empty year goes wrong';
end $$;
rollback;
