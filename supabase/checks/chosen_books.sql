-- Rehearsal only: what the new books are, to look at before the live load.
\set ON_ERROR_STOP on
create temporary view mix as
  select b.*, f.genres, f.popularity, f.writer_year
  from public.books b join public.book_filters f on f.book_id = b.id;

\echo === Books in each genre, main and all, by source
select g.name,
  count(*) filter (where m.primary_genre = g.id) as main,
  count(*) as every,
  count(*) filter (where m.source = 'gutenberg') as gutenberg,
  count(*) filter (where m.source = 'open_library') as open_library
from public.genres g join mix m on m.genres & (1::bigint << g.number) <> 0
group by g.id order by every desc;

\echo === Summaries
select source, coalesce(summary_source, 'none') as summary, count(*) from mix group by 1, 2 order by 1, 3 desc;

\echo === When the writer lived
select source, width_bucket(writer_year::integer, array[500, 1500, 1700, 1800, 1900]) as part, count(*)
from mix group by 1, 2 order by 1, 2;

\copy (select id, title, language, print_year, primary_genre, popularity, scan_id, subjects, left(summary, 200) as summary, (select string_agg(p.name, '; ') from public.book_people bp join public.people p on p.id = bp.person_id where bp.book_id = mix.id) as writers from mix where source = 'open_library' order by id) to 'chosen-books.csv' csv header
