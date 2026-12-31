-- CI only: proves which books count as editions of one book, and what a search, the
-- suggestions and a book page make of them, with invented numbers.
-- Any failed assert stops psql with an error.
begin;
insert into public.genres values ('novels', 'Novels', 1), ('drama', 'Drama', 2), ('adult', 'Adult', 3);
insert into public.people (id, name, original_name, birth_year, death_year) overriding system value values
  (1, 'Mary Shelley', '1', 1797, 1851),
  (2, 'Mary Wollstonecraft Shelley', '2', 1797, 1851), -- the same person in the other source
  (3, 'Jean Webster', '3', 1876, 1916),
  (4, 'Jean Webster', '4', null, null), -- somebody forgot the years
  (5, 'Anonymous', '5', null, null),
  (6, 'Percy Shelley', '6', 1792, 1822),
  (7, 'John Smith', '7', 1800, 1850), (8, 'John Smith', '8', 1850, 1900);
create temporary table sample as select * from (values
  -- One book with three editions
  (1, 'Frankenstein; Or, The Modern Prometheus', 1, 'en', 2, 900, false),
  (2, 'Frankenstein', 2, 'en', 2, 500, false),
  (3, 'FRANKENSTEIN: or, the modern Prometheus.', 1, 'en', 4, 700, false),
  -- and others that are not one of them.
  (4, 'Frankenstein', 1, 'fr', 2, 100, false),
  (5, 'Frankenstein, volume 1', 1, 'en', 2, 90, false),
  (6, 'Frankenstein', 6, 'en', 2, 80, false),
  (7, 'Frankenstein', 1, 'en', 8, 999, true),
  -- The writer has no years once, and the play is another book.
  (11, 'Daddy-Long-Legs', 3, 'en', 2, 400, false),
  (12, 'Daddy Long Legs', 4, 'en', 2, 300, false),
  (13, 'Daddy-Long-Legs: A Comedy in Four Acts', 3, 'en', 4, 200, false),
  -- Two different subtitles, a continuation, and titles that say too little.
  (21, 'The War: A Story', 3, 'en', 2, 60, false),
  (22, 'The War: A Diary', 3, 'en', 2, 59, false),
  (23, 'The War', 3, 'en', 2, 58, false),
  (24, 'Miss Billy', 3, 'en', 2, 57, false),
  (25, 'Miss Billy — Married', 3, 'en', 2, 56, false),
  (26, 'Pee-wee Harris', 3, 'en', 2, 55, false),
  (27, 'Pee-wee Harris: Fixer', 3, 'en', 2, 54, false),
  (28, 'Poems', 1, 'en', 2, 53, false),
  (29, 'Poems', 1, 'en', 2, 52, false),
  (30, 'Beowulf', 5, 'en', 2, 51, false),
  (31, 'Beowulf', 5, 'en', 2, 50, false),
  (32, 'My Life', 7, 'en', 2, 49, false),
  (33, 'My Life', 8, 'en', 2, 48, false)
) as s(id, title, person, language, genres, popularity, adult);
insert into public.books (id, title, language, rights, host_reason, primary_genre)
  select id, title, language, 'Test', 'Test', 'novels' from sample;
insert into public.book_people select id, person, 'author' from sample;
insert into public.people (id, name, original_name) overriding system value values (9, 'A Translator', '9');
insert into public.book_people values (2, 9, 'translator');
insert into public.book_filters (genres, book_id, popularity, has_summary, language, is_adult)
  select genres, id, popularity, false, language, adult from sample;
insert into public.book_kinds select genres, traits, language, count(*) from public.book_filters group by 1, 2, 3;
insert into public.book_search
  select s.id, setweight(to_tsvector('english', public.plain(s.title || ' ' || p.name)), 'A')
  from sample s join public.people p on p.id = s.person;
select public.refresh_editions();
select public.refresh_most_read_books();
select public.refresh_most_read_by_kind();

create function pg_temp.ids(books jsonb) returns integer[] language sql
  as $$ select coalesce(array_agg((b ->> 'id')::integer order by place), '{}')
    from jsonb_array_elements(books) with ordinality as x(b, place) $$;
do $$
declare
  found jsonb := public.search_books('frankenstein');
  plays jsonb := public.search_books('frankenstein', genres => '{drama}');
  everything jsonb := public.search_books();
  book jsonb := public.open_book(1);
begin
  assert (select array_agg(array[work, book_id] order by work, place) from public.editions)
    = '{{1,1},{1,3},{1,2},{11,11},{11,12}}', 'the editions are wrong: '
    || (select string_agg(work || ' ' || book_id, ', ' order by work, place) from public.editions);

  -- A search finds the adult book 7 too. It stays alone.
  assert (select array_agg(x order by x) from unnest(pg_temp.ids(found -> 'books')) x) = '{1,4,5,6,7}',
    'a search shows an edition twice';
  assert found @> '{"total": 7, "spare": 2}', 'the counts of a search are wrong';
  assert (select b -> 'editions' from jsonb_array_elements(found -> 'books') b where b -> 'id' = '1') = '3',
    'a card does not know its editions';
  assert pg_temp.ids(plays -> 'books') = '{3}' and plays @> '{"spare": 0}',
    'a filter hides the only edition that passes it';
  assert everything @> '{"total": 23, "spare": 3}' and jsonb_array_length(everything -> 'books') = 20,
    'the list of all books is wrong';
  assert found -> 'counts' -> 'genres' = '{"novels": 5, "drama": 1, "adult": 1}', 'the filters count otherwise';
  assert pg_temp.ids(public.search_books(genres => '{adult}') -> 'books') = '{7}'
    and pg_temp.ids(public.top_books('adult')) = '{7}', 'the genre of adult books is wrong';

  assert pg_temp.ids(public.suggest_books('franken')) = '{7,1,4,5,6}', 'an edition is suggested twice';
  assert pg_temp.ids(book -> 'other_editions') = '{3,2}', 'the page does not list the other editions';
  assert book -> 'other_editions' -> 1 = '{"id": 2, "title": "Frankenstein", "print_year": null,
    "source": "gutenberg", "helpers": ["A Translator (translator)"]}', 'an edition has another form';
  assert public.open_book(4) -> 'other_editions' = '[]' and public.open_book(7) -> 'other_editions' = '[]',
    'a book has editions that it does not have';
  assert pg_temp.ids(public.more_by(1, 2)) = '{7,4,5,28,29}', 'more by Mary Shelley shows this book again';
  assert (pg_temp.ids(public.more_by(3, 21)))[:2] = '{11,13}', 'more by Jean Webster is wrong';
  assert (pg_temp.ids(public.most_read_of_kind('novels', 'en')))[:3] = '{1,11,5}', 'a row shows an edition twice';
  assert pg_temp.ids(public.top_books('novels', how_many => 20))
    = pg_temp.ids(public.search_books(genres => '{novels}', sort => 'most-read') -> 'books'),
    'a row of a genre is not the same as in the search';
  assert pg_temp.ids(public.top_books('drama', how_many => 100)) @> '{3}'
    and not pg_temp.ids(public.top_books(how_many => 100)) && '{2,3,12}',
    'a row shows a spare edition, or hides the only edition that fits';
  assert pg_temp.ids(public.top_books()) @> '{7}'
    and not pg_temp.ids(public.top_books(without_adult => true)) @> '{7}', 'the home page shows an adult book';
  assert public.list_books('{2}') -> 0 ->> 'editions' = '3', 'a chosen edition does not know the others';

  for i in 1..60 loop
    assert public.surprise() <> all ('{2,3,7,12}'), 'the surprise is an adult book or a spare edition';
  end loop;

  assert public.may_ask_google(), 'the first question of the day is refused';
  update public.questions_for_google set asked = 799;
  assert public.may_ask_google() and not public.may_ask_google(), 'the daily limit does not hold';
  update public.questions_for_google set day = day - 1;
  assert public.may_ask_google(), 'a new day does not begin at 0';
end $$;

-- If the most read edition leaves the library, the others stay.
delete from public.books where id = 1;
do $$
begin
  assert pg_temp.ids(public.search_books('frankenstein', languages => '{en}') -> 'books') @> '{3}'
    and not pg_temp.ids(public.search_books('frankenstein', languages => '{en}') -> 'books') @> '{2}',
    'an edition is lost with another one';
end $$;
rollback;
select 'edition checks passed' as result;
