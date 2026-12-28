-- CI only: proves what a search finds, with a few invented download counts.
-- Any failed assert stops psql with an error.
begin;
insert into public.books (id, title, language, rights, host_reason, search_text)
  select id, title, 'en', 'Test', 'Test', lower(title || ' ' || author)
  from (values
    (1, 'Pride and Prejudice', 'Jane Austen'),
    (2, 'Emma', 'Jane Austen'),
    (3, 'Jane Eyre: An Autobiography', 'Charlotte Bronte'),
    (4, 'Frankenstein; or, the modern prometheus', 'Mary Shelley'),
    (5, 'Gitanjali', 'Rabindranath Tagore'),
    (6, 'Stray Birds', 'Rabindranath Tagore'),
    (7, 'The Time Machine', 'H. G. Wells'),
    (8, 'The Queen of the Air', 'John Ruskin'),
    (9, 'Why Not?', 'Margaret Wynman'),
    (10, 'Little Bo Peep', 'Nobody'),
    (11, 'Bonnie the King', 'Nobody'),
    (12, 'Tion', 'Nobody')
  ) as b(id, title, author);
insert into public.book_popularity select id, 100 - id from public.books;

create function pg_temp.found(query text) returns integer[] language sql
  as 'select coalesce(array_agg(id), ''{}'') from public.search_books(query)';

do $$
declare
  words text;
begin
  -- Only signs, or only common words that are no book's whole title.
  foreach words in array array['!!!', ''';--', '--', 'the', 'of the', 'The!', 'don''t'] loop
    assert pg_temp.found(words) = '{}', words || ' finds books';
  end loop;

  -- A title made only of common words is still found, with or without signs.
  assert pg_temp.found('why not') = '{9}', 'the title "Why Not?" is not found';
  assert pg_temp.found('"Why not?"') = '{9}', 'signs hide the title "Why Not?"';
  assert pg_temp.found('why') = '{}', 'half a title counts as the whole title';

  -- Common words next to a rare word do not add books.
  assert pg_temp.found('the qqq') = '{}', '"the" finds books on its own';
  assert pg_temp.found('of the frankenstien') = '{4}', 'common words hide a spelling mistake';
  assert pg_temp.found('the time machine') = '{7}', 'a normal title is not found';

  -- Only words to leave out.
  assert pg_temp.found('-wells') = '{}', 'a search with only left-out words finds books';

  -- Short words find books that contain them, and nothing that only looks similar.
  assert pg_temp.found('bo') = '{10}', '"bo" does not find exactly its one book';
  assert pg_temp.found('ing') = '{}', '"ing" finds similar words';
  assert pg_temp.found('bo kin') = '{}', 'two short words find similar words';

  -- Spelling mistakes and names work as before.
  assert (pg_temp.found('jane austin'))[1:2] = '{1,2}', 'jane austin has other top results';
  assert pg_temp.found('frankenstien') = '{4}', 'frankenstien has other results';
  assert pg_temp.found('tagore') = '{5,6}', 'tagore has other results';
end $$;

-- An exact match comes first, however many books look similar.
insert into public.books (id, title, language, rights, host_reason, search_text)
  select n, 'Station ' || n, 'en', 'Test', 'Test', 'station ' || n from generate_series(101, 6100) n;
insert into public.book_popularity select n, 1 from generate_series(101, 6100) n;
do $$
begin
  assert (pg_temp.found('tion'))[1] = 12, 'similar books hide the book called "Tion"';
  assert cardinality(pg_temp.found('tion')) = 20, '"tion" finds no similar books';
end $$;

-- The search table follows every change to a book.
update public.books set title = 'Persuasion', search_text = 'persuasion jane austen',
  search_subjects = 'england', language = 'fr' where id = 2;
delete from public.books where id = 7;
do $$
begin
  assert pg_temp.found('emma') = '{}', 'an old title is still found';
  assert pg_temp.found('persuasion england') = '{2}', 'a new title or subject is not found';
  assert (select count(*) from public.search_books('persuasion', 'fr')) = 1, 'an old language is used';
  assert pg_temp.found('time machine') = '{}', 'a deleted book is still found';
end $$;
rollback;

select 'search checks passed' as result;
