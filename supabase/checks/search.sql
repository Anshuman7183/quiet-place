-- Every search in this list as a visitor, 3 times. "First" is the slowest case
-- when the database has just started and has to read from disk.
set role anon;
set statement_timeout = '120s';
do $$
declare
  words text;
  started timestamptz;
  times numeric[];
  ids integer[];
begin
  foreach words in array array[
    'bo', 'ed', 'ing', 'man', 'art', 'tion', 'ster', 'ation', 'stor', 'volu',
    'jane austin', 'frankenstien', 'tagore', 'pride and prejudise',
    -- Spelling mistakes in several words, and very common words.
    'histroy of england', 'wiliam shakespeare', 'charles dikens', 'alice in wonderlnad',
    'frankenstein mary shelly', 'sherlock holmes', 'bhagavad gita', 'poems about death',
    'history', 'fiction', 'the', 'of the', '!!!', ''';--', 'the qqq', '-holmes', 'she'
  ] loop
    times := '{}';
    for i in 1..3 loop
      started := clock_timestamp();
      ids := array(select id from public.search_books(words));
      times := times || round(extract(epoch from clock_timestamp() - started) * 1000, 1);
    end loop;
    raise notice '% | first % ms | then % ms | % books | %',
      rpad(words, 24), lpad(times[1]::text, 7), lpad(least(times[2], times[3])::text, 6),
      lpad(cardinality(ids)::text, 2), ids[1:3];
  end loop;
end $$;
reset role;
