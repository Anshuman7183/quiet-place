-- Rehearsal only: proves that open-library-new-rules or adult-genre changed genres and the mark for
-- uncertain years, and nothing else. It runs after catalogue-corrections, so the books in
-- corrections.csv are left out.
\set ON_ERROR_STOP on
\ir before.sql
create temporary table corrected (what text, id integer, title text, writers text, old text, new text);
\copy corrected from 'corrections.csv' csv header
create temporary table written (like corrected);
\copy written from 'new-rules.csv' csv header

\echo === What changed
select what, count(*), count(*) filter (where old <> new) as another_main_genre from written group by 1;
select old, new, count(*) from written where old <> new group by 1, 2 order by 3 desc limit 30;
\echo === Adult books
select b.id, w.old as genre_before, b.primary_genre as genre_now, left(b.title, 60) as title
from public.books b join public.book_filters f on f.book_id = b.id left join written w on w.id = b.id and w.what = 'genre'
where f.is_adult order by 1;
\echo === Writers for the line of years, from both sources
select count(*) as writers,
  count(*) filter (where birth_year is null or death_year is null) as a_year_is_missing,
  count(*) filter (where years_are_guess and birth_year is not null and death_year is not null) as uncertain,
  count(*) filter (where not years_are_guess and death_year - birth_year not between 12 and 110) as impossible,
  count(*) filter (where not years_are_guess and death_year - birth_year between 12 and 110) as shown
from public.people p
where exists (select from public.book_people c where c.person_id = p.id and c.role = 'author');
\echo === How fast (ms)
\timing on
select public.writers_alive(1890) -> 'total' as alive_in_1890;
select public.writers_alive(1890) -> 'total' as again;
select public.writers_alive(1890, 100) -> 'total' as page_100;
select public.writers_alive(1600) -> 'total' as alive_in_1600;
select public.writers_alive() -> 'total' as all_times;
\timing off

do $$
declare
  wrong bigint;
begin
  select count(*) into wrong
  from before.books old join public.books new on new.id = old.id
  where to_jsonb(old) - 'primary_genre' <> to_jsonb(new) - 'primary_genre'
    and old.id not in (select id from corrected);
  wrong := wrong + (select count(*)
    from before.book_filters old join public.book_filters new on new.book_id = old.book_id
    where to_jsonb(old) - '{genres,is_adult,traits}'::text[] <> to_jsonb(new) - '{genres,is_adult,traits}'::text[]
      and old.book_id not in (select id from corrected));
  wrong := wrong + (select count(*)
    from before.people old join public.people new on new.id = old.id
    where to_jsonb(old) - 'years_are_guess' <> to_jsonb(new) - 'years_are_guess');
  wrong := wrong + (select count(*)
    from before.book_filters old join public.book_filters new on new.book_id = old.book_id
    where old.genres <> new.genres and old.book_id not in (select id from written));
  wrong := wrong + (select count(*)
    from before.book_search old join public.book_search new on new.book_id = old.book_id
    where old.search_words <> new.search_words and old.book_id not in (select id from written));
  wrong := wrong + (select count(*)
    from public.book_filters f join public.books b on b.id = f.book_id
    where f.is_adult <> (b.primary_genre = 'adult')
      or f.is_adult <> (f.genres = (select 1::bigint << number from public.genres where id = 'adult')));
  if wrong > 0 then
    raise exception '% other rows changed', wrong;
  end if;
end $$;
drop schema before cascade;
\echo Only genres and uncertain years changed.
