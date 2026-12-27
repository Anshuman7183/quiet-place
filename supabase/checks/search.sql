-- The top 5 for six real searches, as a visitor and with Supabase's 3-second
-- limit. Two of them have a spelling mistake.
set role anon;
set statement_timeout = '3s';
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('sherlock holmes') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('jane austin') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('bhagavad gita') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('tagore') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('frankenstien') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('poems about death') limit 5;

-- The time inside the database, without the network. Each search runs 5 times.
do $$
declare
  words text;
  started timestamptz;
  times numeric[];
begin
  foreach words in array array[
    'sherlock holmes', 'jane austin', 'bhagavad gita',
    'tagore', 'frankenstien', 'poems about death'
  ] loop
    times := '{}';
    for i in 1..5 loop
      started := clock_timestamp();
      perform * from public.search_books(words);
      times := times || round(extract(epoch from clock_timestamp() - started) * 1000, 1);
    end loop;
    raise notice '%: first % ms, slowest % ms, fastest % ms', words,
      times[1], (select max(t) from unnest(times) t), (select min(t) from unnest(times) t);
  end loop;
end $$;
