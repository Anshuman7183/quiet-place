-- Rehearsal only: proves that catalogue-corrections made the changes in its file,
-- corrections.csv, and no others.
\set ON_ERROR_STOP on
\ir before.sql

create temporary table written (what text, id integer, title text, writers text, old text, new text);
\copy written from 'corrections.csv' csv header

\echo === What changed
select what, count(*) from written group by 1 order by 1;
\echo === Languages
select old, new, count(*) from written where what like 'language%' group by 1, 2 order by 3 desc, 1, 2;
\echo === Books and people before and now
select (select count(*) from before.books) as books_before, (select count(*) from public.books) as books_now,
  (select count(*) from before.people) as people_before, (select count(*) from public.people) as people_now;
\echo === The shown totals
select counts ->> 'books' as books, public.search_catalogue() ->> 'total' as without_adult_books,
  public.search_catalogue(adult => true) ->> 'total' as with_adult_books from public.catalogue_stats;

do $$
declare
  wrong bigint;
begin
  create temporary table done on commit drop as
    select case
        when new.id is null then 'removed'
        when to_jsonb(old) - 'language' = to_jsonb(new) - 'language' then 'language'
        else 'something else'
      end as what, coalesce(old.id, new.id) as id,
      case when new.id is not null then old.language end as old, new.language as new
    from before.books old full join public.books new on new.id = old.id
    where to_jsonb(old) is distinct from to_jsonb(new)
    union all
    select case
        when to_jsonb(old) - '{is_adult,traits,language}'::text[]
          = to_jsonb(new) - '{is_adult,traits,language}'::text[] then 'adult'
        else 'something else'
      end, new.book_id,
      case when old.is_adult then 'yes' else 'no' end, case when new.is_adult then 'yes' else 'no' end
    from before.book_filters old join public.book_filters new on new.book_id = old.book_id
    where to_jsonb(old) - 'language' <> to_jsonb(new) - 'language';
  create temporary table expected on commit drop as
    select replace(what, ' code', '') as what, id, old, new from written;
  select count(*) into wrong
  from ((table done except table expected) union all (table expected except table done)) d;
  if wrong > 0 then
    raise exception '% changes are not as in the file', wrong;
  end if;

  select count(*) into wrong from public.books b
  full join public.book_filters f on f.book_id = b.id where b.language is distinct from f.language;
  if wrong > 0 then
    raise exception '% books have two languages', wrong;
  end if;

  -- The rest may only lose what belonged to a removed book.
  select count(*) into wrong from (
    (select * from before.book_people where book_id in (select id from public.books)
      except table public.book_people)
    union all (table public.book_people except table before.book_people)
  ) p;
  wrong := wrong + (select count(*) from (
    (select * from before.people where id in (select person_id from public.book_people)
      except table public.people)
    union all (table public.people except table before.people)
  ) p);
  wrong := wrong + (select count(*) from public.people p
    where not exists (select from public.book_people where person_id = p.id));
  wrong := wrong + (select count(*) from public.books b
    left join before.book_search old on old.book_id = b.id
    left join public.book_search new on new.book_id = b.id
    where old.search_words is distinct from new.search_words);
  if wrong > 0 then
    raise exception '% other rows changed', wrong;
  end if;
end $$;
drop schema before cascade;
\echo The changes are exactly those in the file.
