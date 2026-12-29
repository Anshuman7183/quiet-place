-- The speed of 31 searches and of the filters, as a visitor, 3 times each. "First"
-- is the slowest case, when the database has just started and reads from disk.
set role anon;
set statement_timeout = '120s';
create function pg_temp.measure(what text, call text) returns void language plpgsql as $$
declare
  started timestamptz;
  times numeric[] := '{}';
  answer jsonb;
begin
  for i in 1..3 loop
    started := clock_timestamp();
    execute 'select public.search_catalogue(' || call || ')' into answer;
    times := times || round(extract(epoch from clock_timestamp() - started) * 1000, 1);
  end loop;
  raise notice '% | first % ms | then % ms | % books, % similar | %',
    rpad(what, 38), lpad(times[1]::text, 7), lpad(least(times[2], times[3])::text, 6),
    lpad(answer ->> 'total', 6), answer ->> 'similar', left(answer #>> '{books,0,title}', 40);
end $$;

do $$
declare
  words text;
begin
  foreach words in array array[
    'bo', 'ed', 'ing', 'man', 'art', 'tion', 'ster', 'ation', 'stor', 'volu',
    'jane austin', 'frankenstien', 'tagore', 'pride and prejudise',
    -- Spelling mistakes in several words, and very common words.
    'histroy of england', 'wiliam shakespeare', 'charles dikens', 'alice in wonderlnad',
    'frankenstein mary shelly', 'sherlock holmes', 'bhagavad gita', 'poems about death',
    'history', 'fiction', 'the', 'of the', '!!!', ''';--', 'the qqq', '-holmes', 'she',
    -- These found unrelated books in December 2026.
    'premchand', 'harry potter', 'the hobbit'
  ] loop
    perform pg_temp.measure(words, format('%L', words));
  end loop;
  perform pg_temp.measure('no words, no filters', '');
  perform pg_temp.measure('no words, sorted by title', 'sort => ''title''');
  perform pg_temp.measure('no words, page 100', 'page => 100');
  perform pg_temp.measure('poetry', 'genres => ''{poetry}''');
  perform pg_temp.measure('French', 'languages => ''{fr}''');
  perform pg_temp.measure('printed before 1600', 'printed => ''{before-1600}''');
  perform pg_temp.measure('history, travel; French, German; 1800s',
    'genres => ''{history,travel}'', languages => ''{fr,de}'', lived => ''{1800s}''');
  perform pg_temp.measure('famous, easy, with summary',
    'famous => true, ease => ''{easy}'', with_summary => true');
  perform pg_temp.measure('"history" in the Archive', '''history'', places => ''{archive}''');
end $$;
reset role;

-- What the job that keeps the search awake costs, if it is there.
do $$
declare
  plan json;
begin
  if to_regprocedure('public.keep_search_awake()') is null then
    return;
  end if;
  for i in 1..3 loop
    execute 'explain (analyze, buffers, format json) select public.keep_search_awake()' into plan;
    raise notice 'keep_search_awake: % ms, % MB read, of that % MB from disk',
      round((plan -> 0 ->> 'Execution Time')::numeric),
      ((plan -> 0 -> 'Plan' ->> 'Shared Hit Blocks')::int
        + (plan -> 0 -> 'Plan' ->> 'Shared Read Blocks')::int) * 8 / 1024,
      (plan -> 0 -> 'Plan' ->> 'Shared Read Blocks')::int * 8 / 1024;
  end loop;
end $$;
