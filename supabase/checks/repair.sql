-- Rehearsal only: what a repair changed, next to the files from copy_live.sh.
\set ON_ERROR_STOP on

create schema before;
create table before.books (like public.books);
create table before.people (like public.people);
create table before.book_people (like public.book_people);
create table before.book_filters (like public.book_filters);
create table before.book_search (like public.book_search);
\copy before.books from 'before-books.tsv'
\copy before.people from 'before-people.tsv'
\copy before.book_people from 'before-book_people.tsv'
\copy before.book_filters from 'before-book_filters.tsv'
\copy before.book_search from 'before-book_search.tsv'
analyze;

create temporary view changes as
  select coalesce(old.id, new.id) as id, old.title, old.scan_id as old_scan, new.scan_id as new_scan,
    old.print_year as old_year, new.print_year as new_year, old.language as old_language,
    new.language as new_language,
    case when old.id is null then 'added' when new.id is null then 'gone'
      when old.scan_id <> new.scan_id then 'another scan' else 'only other details' end as change
  from before.books old full join public.books new on new.id = old.id
  where to_jsonb(old) is distinct from to_jsonb(new);

\echo === Books that changed. Only "gone" and "another scan" are allowed
select change, count(*) from changes group by 1 order by 1;
\echo === Books before and now
select (select count(*) from before.books) as before, count(*) as now,
  count(*) filter (where source = 'gutenberg') as gutenberg,
  count(*) filter (where source = 'open_library') as open_library
from public.books;
\echo === People before and now, and people without a book, which must be 0
select (select count(*) from before.people) as before, count(*) as now,
  count(*) filter (where not exists (select from public.book_people where person_id = p.id)) as without_book
from public.people p;

\echo === The shown totals
select counts ->> 'books' as books, public.search_catalogue() ->> 'total' as catalogue,
  public.search_catalogue(with_summary => true) ->> 'total' as with_summary from public.catalogue_stats;

\copy (select c.id, c.change, c.title, (select string_agg(p.name, '; ') from before.book_people bp join before.people p on p.id = bp.person_id where bp.book_id = c.id) as writers, c.old_scan, c.new_scan, c.old_year, c.new_year, c.old_language, c.new_language from changes c order by c.id) to 'repaired-books.csv' csv header

-- Everything about the other books must be as it was.
do $$
declare
  wrong bigint;
begin
  select count(*) into wrong from before.books old full join public.books new on new.id = old.id
  where to_jsonb(old) is distinct from to_jsonb(new)
    and (old.id is null or old.source <> 'open_library' or old.scan_id = new.scan_id);
  if wrong > 0 then
    raise exception '% books changed that were right', wrong;
  end if;

  create temporary table touched on commit drop as
    select old.id from before.books old left join public.books new on new.id = old.id
    where to_jsonb(old) is distinct from to_jsonb(new);
  select count(*) into wrong from (
    (table before.book_people except table public.book_people)
    union all (table public.book_people except table before.book_people)
  ) p where book_id not in (select id from touched);
  wrong := wrong + (select count(*) from before.book_filters old
    full join public.book_filters new on new.book_id = old.book_id
    where to_jsonb(old) is distinct from to_jsonb(new)
      and coalesce(old.book_id, new.book_id) not in (select id from touched));
  wrong := wrong + (select count(*) from before.book_search old
    full join public.book_search new on new.book_id = old.book_id
    where old.search_words is distinct from new.search_words
      and coalesce(old.book_id, new.book_id) not in (select id from touched));
  wrong := wrong + (select count(*) from before.people old join public.people new on new.id = old.id
    where to_jsonb(old) is distinct from to_jsonb(new));
  if wrong > 0 then
    raise exception '% other rows changed that were right', wrong;
  end if;
end $$;
drop schema before cascade;
