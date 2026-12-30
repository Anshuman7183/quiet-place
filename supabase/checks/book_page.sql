-- CI only: proves what the page of a book gets, with a few invented books.
-- Any failed assert stops psql with an error.
begin;
insert into public.genres values ('drama', 'Drama', 1), ('poetry', 'Poetry', 2), ('adult', 'Adult', 3);
create temporary table sample as select * from (values
  (1, 'First play', 'Anna', 'author', 'en', 2, 1850, 900, false),
  (2, 'Second play', 'Anna', 'author', 'en', 2, 1850, 800, false),
  (3, 'A play for adults', 'Anna', 'author', 'en', 8, 1850, 999, true),
  (4, 'Play in verse', 'Bertha', 'author', 'en', 6, 1650, 700, false),
  (5, 'Play without years', 'Clara', 'editor', 'en', 2, null, 600, false),
  (6, 'Pièce', 'Dora', 'translator', 'fr', 2, 1850, 500, false),
  (7, 'Old play', 'Emil', 'author', 'en', 2, 499, 400, false)
) as s(id, title, person, role, language, genres, writer_year, popularity, adult);
insert into public.books (id, title, language, rights, host_reason, primary_genre)
  select id, title, language, 'Test', 'Test', case when adult then 'adult' else 'drama' end from sample;
insert into public.people (id, name, original_name, birth_year, death_year) overriding system value
  select min(id), person, person, 1810, 1870 from sample group by person;
insert into public.book_people select s.id, p.id, s.role from sample s join public.people p on p.name = s.person;
insert into public.book_filters
  (genres, book_id, popularity, has_summary, language, is_adult, writer_year)
  select genres, id, popularity, false, language, adult, writer_year from sample;
insert into public.book_kinds select genres, traits, language, count(*) from public.book_filters group by 1, 2, 3;
select public.refresh_most_read_by_kind();

create function pg_temp.ids(books jsonb) returns integer[] language sql
  as $$ select coalesce(array_agg((b ->> 'id')::integer order by place), '{}')
    from jsonb_array_elements(books) with ordinality as x(b, place) $$;
do $$
declare
  book jsonb := public.open_book(4);
begin
  assert pg_temp.ids(public.most_read_of_kind('drama', 'en')) = '{1,2,4,5,7}',
    'the most read plays are wrong, or an adult book is there';
  assert pg_temp.ids(public.most_read_of_kind('drama', 'en', 4)) = '{1,2}', 'the 1800s are wrong';
  assert pg_temp.ids(public.most_read_of_kind('drama', 'en', 0)) = '{7}', 'before 500 is wrong';
  assert pg_temp.ids(public.most_read_of_kind('poetry', 'en', 2)) = '{4}', 'a second genre does not count';
  assert pg_temp.ids(public.most_read_of_kind('adult', 'en')) = '{3}', 'the genre of adult books is wrong';
  assert public.most_read_of_kind('nonsense', 'en') = '[]', 'an unknown genre finds books';
  assert public.most_read_of_kind('drama', 'en') -> 3 = '{"id": 5, "title": "Play without years",
    "authors": ["Clara (editor)"], "language": "en", "primary_genre": "drama", "editions": 1}', 'a card has another form';
  assert pg_temp.ids(public.more_by(1, 1)) = '{3,2}', 'more by Anna is wrong';
  assert public.more_by(1, 2) -> 1 ->> 'title' = 'First play', 'the book itself is there';
  assert public.more_by(999, 1) = '[]', 'nobody has books';
  assert pg_temp.ids(public.list_books('{5,1,77}')) = '{5,1}', 'the order of a list is lost';
  assert book ->> 'title' = 'Play in verse' and book ->> 'popularity' = '700', 'the book is not there';
  assert book -> 'persons' -> 0 @> '{"name": "Bertha", "role": "author", "birth_year": 1810, "years_are_guess": false}',
    'its people are not there';
  assert book -> 'genre_names' = '{"drama": "Drama", "poetry": "Poetry"}', 'its genres are not there';
  assert public.open_book(77) is null, 'a missing book is not null';
end $$;
-- The same books as the search gives with these filters, which it replaces.
do $$
declare
  kind record;
begin
  for kind in
    select g.id, k.* from public.most_read_by_kind k join public.genres g on g.number = k.genre
  loop
    assert kind.books[:20] = pg_temp.ids(public.search_books(
      genres => array[kind.id], languages => array[kind.language], sort => 'most-read',
      lived => case when kind.lived >= 0 then array[(array['before-500', '500-1500', '1500-1700',
        '1700s', '1800s', '1900s'])[kind.lived + 1]] else '{}' end
    ) -> 'books'), 'another answer than the search for ' || kind::text;
  end loop;
end $$;
rollback;
select 'book page checks passed' as result;
