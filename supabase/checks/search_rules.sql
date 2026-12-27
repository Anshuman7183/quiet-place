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
    (9, 'Why Not?', 'Margaret Wynman')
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

  -- Spelling mistakes and names work as before.
  assert (pg_temp.found('jane austin'))[1:2] = '{1,2}', 'jane austin has other top results';
  assert pg_temp.found('frankenstien') = '{4}', 'frankenstien has other results';
  assert pg_temp.found('tagore') = '{5,6}', 'tagore has other results';
end $$;
rollback;

select 'search checks passed' as result;
