-- CI only: proves what comes while somebody types, with a few invented numbers.
-- Any failed assert stops psql with an error.
begin;
insert into public.genres values ('fiction', 'Fiction', 1);
create temporary table sample as select * from (values
  (1, 'Pride and Prejudice', 'Jane Austen', 900, false),
  (2, 'Frankenstein; or, the modern prometheus', 'Mary Shelley', 800, false),
  (3, 'Dracula', 'Bram Stoker', 700, false),
  (4, 'The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 600, false),
  (5, 'The Memoirs of Sherlock Holmes', 'Arthur Conan Doyle', 650, false),
  (6, 'Gitanjali', 'Rabindranath Tagore', 500, false),
  (7, 'Shell Collecting', 'Daniel Franken', 400, false),
  (8, 'Life in Togo', 'George Drach', 300, false),
  (9, 'Alice''s Adventures in Wonderland', 'Lewis Carroll', 200, false),
  (10, 'Sherlock for adults', 'Nobody', 999, true),
  (11, 'An Essay', 'Søren Berg', 100, false),
  (12, 'The Prejudices of Critics', 'Nobody', 90, false)
) as s(id, title, author, popularity, adult);
insert into public.books (id, title, language, rights, host_reason, primary_genre)
  select id, title, 'en', 'Test', 'Test', 'fiction' from sample;
insert into public.people (id, name, original_name) overriding system value
  select id, author, id::text from sample;
insert into public.book_people select id, id, 'author' from sample;
insert into public.book_filters (genres, book_id, popularity, has_summary, language, is_adult)
  select 2, id, popularity, false, 'en', adult from sample;
insert into public.book_search
  select id, setweight(to_tsvector('english', public.plain(title || ' ' || author)), 'A')
    || setweight(to_tsvector('english', 'sherbet'), 'C')
  from sample;

create function pg_temp.typed(words text) returns integer[] language sql
  as $$ select coalesce(array_agg((b ->> 'id')::integer order by place), '{}')
    from jsonb_array_elements(public.suggest_books(words)) with ordinality as x(b, place) $$;
create function pg_temp.check_suggestions() returns void language plpgsql as $$
declare
  words text;
begin
  assert pg_temp.typed('sherl') = '{10,5,4}', 'sherl does not find Sherlock Holmes, the most read first';
  assert pg_temp.typed('frankens') = '{2}', 'frankens does not find only Frankenstein';
  assert pg_temp.typed('dracu') = '{3}', 'dracu does not find only Dracula';
  assert pg_temp.typed('tago') = '{6}', 'tago does not find only Tagore';
  assert pg_temp.typed('pride and prej') = '{1}', 'pride and prej does not find its book';
  assert pg_temp.typed('Prejudice') = '{1,12}', 'a finished word is not found';
  assert pg_temp.typed('tagore gitan') = '{6}', 'a writer and a title do not work together';
  assert pg_temp.typed('alice''s adv') = '{9}', 'signs inside a word are a problem';
  assert pg_temp.typed('sør') = '{11}', 'letters with a stroke are not found';
  assert pg_temp.typed('sherb') = '{}', 'a subject counts as a title';
  assert pg_temp.typed('adults') = '{10}', 'an adult book is not suggested';
  foreach words in array array['', '!!!', ''';--', ':*', 'qqq', '\', '& | !'] loop
    assert pg_temp.typed(words) = '{}', words || ' finds books';
  end loop;
end $$;

-- From the small table, and then only from the big one.
select public.refresh_most_read_books();
select pg_temp.check_suggestions();
do $$
begin
  assert pg_temp.typed('pride an') = '{1}', 'a common word hides a book';
  assert pg_temp.typed('the') = '{2,5,4,12}', 'a common word finds nothing';
  assert public.suggest_books('dracu') = '[{"id": 3, "title": "Dracula", "authors": ["Bram Stoker"], "primary_genre": "fiction"}]',
    'the answer has another form';
end $$;
select public.refresh_most_read_books(0);
select pg_temp.check_suggestions();
rollback;
select 'suggestion checks passed' as result;
