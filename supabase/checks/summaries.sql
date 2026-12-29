-- Summaries from Open Library: how many there are, if the filter agrees with the
-- books, and 100 to read next to their titles. Reads only.
\set ON_ERROR_STOP on

\echo === Books from Open Library
select count(*) as books, count(summary) as with_summary,
  count(*) filter (where summary is null and subjects is null) as without_summary_and_subjects
from public.books where source = 'open_library';

\echo === The filter "Has a summary". All three numbers must be the same, and wrong must be 0
select
  (select count(summary) from public.books) as books,
  public.search_catalogue(with_summary => true) ->> 'total' as filtered,
  public.search_catalogue() -> 'counts' -> 'extras' ->> 'summary' as shown,
  (select count(*) from public.books b join public.book_filters f on f.book_id = b.id
    where f.has_summary <> (b.summary is not null)) as wrong;

\echo === Summaries with an e-mail address, which must be 0
select count(*) as with_address from public.books
where summary_source = 'open_library' and summary ~ '[[:alnum:]_.+-]+@[[:alnum:]_-]+\.[[:alnum:]]';

\pset format unaligned
\pset tuples_only on
\echo === Books that had a wrong summary. None may have one now
select id, left(title, 50), coalesce('SUMMARY: ' || left(summary, 60), 'no summary, subjects: ' || left(subjects, 60))
from public.books
where id in (
  1003716869, 1001711889, 1007774370, 1015091493, 1020951384,
  1001117701, 1003370586, 1011790975, 1011883989, 1016761716,
  1024989604, 1007720433, 1002518196, 1000197391
) order by id;

-- Change the word in "order by" to get another 100.
\echo === 100 summaries, always the same ones as long as the books stay
select b.id || ' ' || left(b.title, 90) || ' | '
    || (select coalesce(string_agg(p.name, '; '), '') from public.book_people bp
        join public.people p on p.id = bp.person_id where bp.book_id = b.id)
    || ' | ' || b.print_year || E'\n    > ' || left(regexp_replace(b.summary, '\s+', ' ', 'g'), 260)
from public.books b
where b.summary_source = 'open_library'
order by md5(b.id || ' second')
limit 100;
