-- CI only: proves what a search and the filters find, with invented numbers.
-- Any failed assert stops psql with an error.
begin;
insert into public.genres values ('fiction', 'Fiction', 1), ('poetry', 'Poetry', 2), ('history', 'History', 3);

create temporary table sample as select * from (values
  (1, 'Pride and Prejudice', 'Jane Austen', 'en', 1, 1815, 900, 60, true, true),
  (2, 'Emma', 'Jane Austen', 'en', 1, 1815, 800, 72, true, false),
  (3, 'Jane Eyre: An Autobiography', 'Charlotte Bronte', 'en', 1, 1855, 700, 75, true, true),
  (4, 'Frankenstein; or, the modern prometheus', 'Mary Shelley', 'en', 1, 1837, 600, 55, true, true),
  (5, 'Gitanjali', 'Rabindranath Tagore', 'en', 2, 1901, 500, 90, true, false),
  (6, 'Stray Birds', 'Rabindranath Tagore', 'en', 2, 1901, 400, 90, false, false),
  (7, 'The Time Machine', 'H. G. Wells', 'en', 1, 1906, 300, 70, true, true),
  (8, 'The Tale of Peter Rabbit', 'Beatrix Potter', 'en', 1, 1906, 290, 80, true, true),
  (9, 'Why Not?', 'Margaret Wynman', 'en', 1, null, 200, null, true, false),
  (10, 'Little Bo Peep', 'Nobody', 'en', 2, null, 190, null, true, false),
  (11, 'Leviathan', 'Thomas Hobbes', 'en', 3, 1628, 180, 40, true, false),
  (12, 'Poesias', 'Luis de Camoes', 'fr', 2, 1564, 170, null, true, false),
  (13, 'De rerum natura', 'Lucretius', 'la', 2, -55, 160, null, false, false),
  (1000000014, 'A history of the bee', 'Søren Berg', 'fr', 3, 1700, 150, null, false, false),
  (1000000015, 'An older history', 'Nobody', 'hi', 3, null, 140, null, false, false)
) as s(id, title, author, language, genre, writer_year, popularity, ease, has_summary, is_famous);

insert into public.books (id, title, language, rights, host_reason, print_year, scan_id)
  select id, title, language, 'Test', 'Test', case id when 1000000014 then 1750 when 1000000015 then 1899 end,
    case when id > 1000000000 then 'scan' || id end
  from sample;
insert into public.book_filters
  (genres, book_id, popularity, writer_year, print_year, reading_ease, has_summary, is_famous,
    language, title_key, author_key)
  select 1 << s.genre, s.id, s.popularity, s.writer_year, b.print_year, s.ease, s.has_summary,
    s.is_famous, s.language, public.plain(s.title), public.plain(s.author)
  from sample s join public.books b on b.id = s.id;
insert into public.book_search
  select id, setweight(to_tsvector('english', public.plain(title || ' ' || author)), 'A')
    || setweight(to_tsvector('english', case id when 1000000015 then 'insects' else '' end), 'C')
  from sample;
insert into public.known_words
  select distinct word, 3 from sample, regexp_split_to_table(public.plain(title || ' ' || author), '\W+') word
  where length(word) >= 4;

insert into public.book_kinds select genres, traits, language, count(*) from public.book_filters group by 1, 2, 3;

-- The numbers of the books found, in order. The second one leaves out similar books.
create function pg_temp.found(query text) returns integer[] language sql
  as $$ select coalesce(array_agg((b ->> 'id')::integer order by place), '{}')
    from jsonb_array_elements(public.search_catalogue(query) -> 'books') with ordinality as x(b, place) $$;
create function pg_temp.exact(query text) returns integer[] language sql
  as $$ select coalesce(array_agg((b ->> 'id')::integer order by place), '{}')
    from jsonb_array_elements(public.search_catalogue(query) -> 'books') with ordinality as x(b, place)
    where not (b ->> 'is_similar')::boolean $$;
create function pg_temp.ids(answer jsonb) returns integer[] language sql
  as $$ select coalesce(array_agg((b ->> 'id')::integer order by place), '{}')
    from jsonb_array_elements(answer -> 'books') with ordinality as x(b, place) $$;

create function pg_temp.check_words() returns void language plpgsql as $$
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
  assert pg_temp.exact('the time machine') = '{7}', 'a normal title is not found';
  assert pg_temp.found('-wells') = '{}', 'a search with only left-out words finds books';

  -- Short words find books that contain them, and nothing that only looks similar.
  assert pg_temp.found('bo') = '{10}', '"bo" does not find exactly its one book';
  assert pg_temp.found('ing') = '{}', '"ing" finds similar words';

  -- Spelling mistakes are found, and marked as similar.
  assert pg_temp.found('jane austin') = '{1,2}', 'jane austin has other results';
  assert pg_temp.exact('jane austin') = '{}', 'a similar book counts as a match';
  assert pg_temp.found('frankenstien') = '{4}', 'two swapped letters in a long word are not found';
  assert pg_temp.found('frankenstein mary shelly') = '{4}', 'a missing letter is not found';
  assert pg_temp.found('wlels') = '{7}', 'two swapped letters in a short word are not found';
  assert pg_temp.found('pride and prejudise') = '{1}', 'a wrong letter is not found';
  assert pg_temp.found('tagore') = '{5,6}', 'tagore has other results';
  assert pg_temp.exact('soren') = '{1000000014}', 'letters with a stroke are not found';

  -- Found by the reviewer on 28 December 2026: these showed unrelated books.
  assert pg_temp.found('premchand') = '{}', 'premchand finds Pride and Prejudice';
  assert pg_temp.found('Harry Potter') = '{}', 'Harry Potter finds Peter Rabbit';
  assert pg_temp.found('The Hobbit') = '{}', 'The Hobbit finds Thomas Hobbes';
  -- A word we know may only become a word that sounds the same.
  insert into public.known_words values ('porter', 3), ('austin', 3) on conflict do nothing;
  assert public.close_words('potter') = '{}', 'potter becomes porter';
  assert public.close_words('austin') = '{austen}', 'austin does not become austen';
  assert public.close_words('pottar') = '{potter}', 'an unknown word is not corrected';
  -- A subject counts for a word that is right, but not together with a guess.
  assert pg_temp.found('nobody insects') = '{1000000015}', 'a subject is not searched';
  assert pg_temp.found('nobudy insects') = '{}', 'a guess also looks at subjects';
end $$;
select pg_temp.check_words();

-- The same rules hold if every word is common and has its list of books ready.
savepoint without_lists;
select public.refresh_common_words(at_least => 1);
select pg_temp.check_words();
do $$
begin
  assert (select in_title from public.common_words where word = 'tagor') = '{5,6}', 'a list is wrong';
  assert (select elsewhere from public.common_words where word = 'insect') = '{1000000015}',
    'a word in the subjects counts as a title';
  assert pg_temp.exact('jane -eyre') = '{1,2}', 'a word with a minus sign is not left out';
  assert pg_temp.exact('"history older"') = '{}', 'the order inside quotes is ignored';
  -- Without the big table only the lists can answer.
  delete from public.book_search where book_id < 100;
  assert pg_temp.exact('Rabindranath TAGORE') = '{5,6}', 'the lists are not used';
end $$;
select public.refresh_common_words(at_least => 1000);
do $$
begin
  assert (select count(*) from public.common_words) = 0, 'old lists stay';
end $$;
rollback to savepoint without_lists;

-- Filters without words. On 28 December 2026 they showed nothing.
do $$
declare
  answer jsonb;
begin
  assert pg_temp.ids(public.search_catalogue(genres => '{poetry}')) = '{5,6,10,12,13}',
    'a genre alone does not list its most read books';
  assert pg_temp.ids(public.search_catalogue(languages => '{fr}')) = '{12,1000000014}',
    'a language alone does not list its most read books';
  assert pg_temp.ids(public.search_catalogue(genres => '{poetry,history}', languages => '{fr,la,hi}'))
    = '{12,13,1000000014,1000000015}', 'several options do not work together';
  assert pg_temp.ids(public.search_catalogue('tagore', genres => '{history}')) = '{}',
    'a filter is ignored in a search with words';
  assert pg_temp.ids(public.search_catalogue(genres => '{nonsense}')) = '{}',
    'an unknown genre finds every book';
  assert pg_temp.ids(public.search_catalogue(lived => '{nonsense}')) = '{}',
    'an unknown period finds every book';

  assert pg_temp.ids(public.search_catalogue(lived => '{before-500}')) = '{13}', 'before 500';
  assert pg_temp.ids(public.search_catalogue(lived => '{1500-1700}')) = '{11,12}', '1500s and 1600s';
  assert pg_temp.ids(public.search_catalogue(lived => '{1700s}')) = '{1000000014}', '1700s';
  assert pg_temp.ids(public.search_catalogue(printed => '{1700s,after-1900}')) = '{1000000014}', 'printed';
  assert pg_temp.ids(public.search_catalogue(places => '{archive}')) = '{1000000014,1000000015}', 'place';
  assert pg_temp.ids(public.search_catalogue(places => '{quiet-place}')) = '{}', 'nothing is readable yet';
  assert pg_temp.ids(public.search_catalogue(ease => '{hard}')) = '{11}', 'reading ease';
  assert pg_temp.ids(public.search_catalogue(ease => '{medium}')) = '{1,4}', 'reading ease';
  assert pg_temp.ids(public.search_catalogue(famous => true)) = '{1,3,4,7,8}', 'famous books';
  assert not pg_temp.ids(public.search_catalogue(with_summary => true)) && '{6,13}', 'with a summary';

  assert (pg_temp.ids(public.search_catalogue(sort => 'title')))[1:3] = '{1000000014,1000000015,13}',
    'sort by title';
  assert (pg_temp.ids(public.search_catalogue(sort => 'author')))[1:2] = '{8,3}', 'sort by author';
  assert (pg_temp.ids(public.search_catalogue(sort => 'oldest')))[1:2] = '{13,12}', 'oldest writer';
  assert (pg_temp.ids(public.search_catalogue(sort => 'newest')))[1:2] = '{7,8}', 'newest writer';
  assert (public.search_catalogue(sort => 'newest') -> 'books' -> -1 ->> 'id')::integer
    in (9, 10, 1000000015), 'writers without a year are not last';

  -- The counts of a filter leave out that filter itself, so more options can be added.
  answer := public.search_catalogue(genres => '{poetry}', languages => '{en}');
  assert (answer ->> 'total')::integer = 3, 'wrong total';
  assert answer -> 'counts' -> 'languages' = '{"en": 3, "fr": 1, "la": 1}', 'wrong language counts';
  assert answer -> 'counts' -> 'genres' = '{"fiction": 7, "poetry": 3, "history": 1}', 'wrong genre counts';
  assert answer -> 'counts' -> 'places' = '{"gutenberg": 3}', 'an empty option is counted';
  assert answer -> 'counts' -> 'extras' = '{"summary": 2}', 'wrong counts of books with a summary';
  assert public.search_catalogue('tagore') -> 'counts' -> 'genres' = '{"poetry": 2}',
    'the counts ignore the words';
  assert public.search_catalogue(page => 2) -> 'books' = '[]', 'page 2 repeats page 1';
end $$;

-- The most read book is for adults. Only its title or its writer finds it.
savepoint without_adult_books;
insert into public.books (id, title, language, rights, host_reason)
  values (301, 'The Garden of Roses', 'en', 'Test', 'Test');
insert into public.book_filters (genres, book_id, popularity, has_summary, is_famous, is_adult, language)
  values (1 << 2, 301, 5000, true, true, true, 'en');
insert into public.book_search values (301,
  setweight(to_tsvector('english', 'the garden of roses anacreon'), 'A')
  || setweight(to_tsvector('english', 'insects'), 'C'));
insert into public.known_words values ('garden', 3), ('anacreon', 3);
truncate public.book_kinds;
insert into public.book_kinds select genres, traits, language, count(*) from public.book_filters group by 1, 2, 3;
do $$
declare
  answer jsonb;
begin
  answer := public.search_catalogue(genres => '{poetry}');
  assert pg_temp.ids(answer) = '{5,6,10,12,13}', 'a list shows an adult book';
  assert (answer ->> 'total')::integer = 5, 'the total counts an adult book';
  assert answer -> 'counts' -> 'genres' = '{"fiction": 7, "poetry": 5, "history": 3}', 'a genre counts it';
  assert answer -> 'counts' -> 'extras' = '{"summary": 3, "adult": 1}', 'the options count it wrongly';
  assert public.search_catalogue(genres => '{history}') -> 'counts' -> 'extras' -> 'adult' is null,
    'an adult book is counted for the wrong genre';
  assert pg_temp.ids(public.search_catalogue(famous => true)) = '{1,3,4,7,8}', 'it is a famous book';

  assert pg_temp.found('garden of roses') = '{301}', 'its title does not find an adult book';
  assert pg_temp.found('anacreon') = '{301}', 'its writer does not find an adult book';
  assert (public.search_catalogue('anacreon') ->> 'total')::integer = 1, 'the total leaves it out';
  assert pg_temp.found('insects') = '{1000000015}', 'a subject finds an adult book';
  assert pg_temp.found('roses insects') = '{}', 'a subject helps to find an adult book';
  answer := public.search_catalogue('gardne roses');
  assert pg_temp.ids(answer) = '{}' and (answer ->> 'similar')::integer = 0, 'it is a similar book';
  assert answer -> 'counts' -> 'extras' = '{"adult": 1}', 'the page cannot say that there is one';

  -- With the option it is a book like all others.
  answer := public.search_catalogue(adult => true);
  assert (pg_temp.ids(answer))[1:2] = '{301,1}', 'the most read book is not first';
  assert (answer ->> 'total')::integer = 16, 'the total is wrong with adult books';
  assert (answer -> 'counts' -> 'extras' ->> 'famous')::integer = 6, 'it is no famous book';
  assert pg_temp.ids(public.search_catalogue('insects', adult => true)) = '{301,1000000015}',
    'a subject does not find it';
  assert pg_temp.ids(public.search_catalogue('gardne roses', adult => true)) = '{301}',
    'a spelling mistake does not find it';
  assert pg_temp.ids(public.search_catalogue(genres => '{fiction}', adult => true)) = '{1,2,3,4,7,8,9}',
    'the option finds books of another genre';

  assert (public.read_book(301) ->> 'is_adult')::boolean, 'its page does not know';
  assert not (public.read_book(1) ->> 'is_adult')::boolean, 'the page of another book is wrong';
  perform public.keep_search_awake();
end $$;
rollback to savepoint without_adult_books;

-- With 20 exact matches, similar books are left out. With fewer, exact ones come first.
insert into public.books (id, title, language, rights, host_reason)
  select n, 'Statoin ' || n, 'en', 'Test', 'Test' from generate_series(101, 125) n
  union all select n, 'Station ' || n, 'en', 'Test', 'Test' from generate_series(201, 219) n;
insert into public.book_filters (genres, book_id, popularity, has_summary, language)
  select 2, id, id, false, 'en' from public.books where id between 101 and 219;
insert into public.book_search
  select id, setweight(to_tsvector('english', lower(title)), 'A') from public.books where id between 101 and 219;
insert into public.known_words values ('station', 19), ('statoin', 25);
do $$
begin
  assert cardinality(pg_temp.exact('statoin')) = 20, 'exact matches are missing';
  assert (public.search_catalogue('statoin') ->> 'similar')::integer = 0, 'similar books are added to many exact ones';
  assert (pg_temp.found('station'))[19:20] = '{201,125}', 'exact matches do not come first';
  assert (public.search_catalogue('station') ->> 'similar')::integer = 25, 'similar books are not counted';
end $$;

-- The page that is live until the merge still works, and shows no books it cannot link to.
do $$
begin
  assert (select array_agg(id) from public.search_books('tagore')) = '{5,6}', 'the old search fails';
  assert (select count(*) from public.search_books('history')) = 0, 'the old search shows new books';
end $$;
rollback;

select 'search checks passed' as result;
