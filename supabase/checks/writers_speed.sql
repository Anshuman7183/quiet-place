-- How long "Walk through time" waits, as a visitor. The first of two is the slow one.
set role anon;
set statement_timeout = '60s';
\timing on
select public.writers_alive(1890) -> 'total' as alive_in_1890;
select public.writers_alive(1890) -> 'total' as again;
select public.writers_alive(1890, 100) -> 'total' as page_100;
select public.writers_alive(1600) -> 'total' as alive_in_1600;
select public.writers_alive(-400) -> 'total' as alive_in_400_bc;
\timing off
reset role;
\echo === Writers for the line of years
select count(*) as writers,
  count(*) filter (where birth_year is null or death_year is null) as a_year_is_missing,
  count(*) filter (where death_year - birth_year not between 12 and 110) as impossible,
  count(*) filter (where death_year - birth_year between 12 and 110) as shown,
  count(*) filter (where death_year - birth_year between 12 and 110 and years_are_guess) as with_about
from public.people p
where exists (select from public.book_people c where c.person_id = p.id and c.role = 'author');
select name, birth_year, death_year, years_are_guess from public.people
where name in ('Plato', 'Geoffrey Chaucer', 'Homer', 'Daniel Defoe') order by name;
