-- What comes while somebody types, and how fast, as a visitor. The first of three is
-- the slow one. Adult books must never be there.
select pg_size_pretty(pg_total_relation_size('public.most_read_books')) as most_read_books,
  (select count(*) from public.most_read_books) as books;
set role anon;
do $$
declare
  words text;
  started timestamptz;
  times numeric[];
  answer jsonb;
begin
  foreach words in array array[
    'sherl', 'frankens', 'dracu', 'tago', 'pride and prej',
    'an', 'th', 'xq', 'the', 'history of the', 'pride an', 'kah', 'prem', 'letters fr', 'prejudice',
    'premchand', 'mutzenb', 'fanny hil', 'kama su', 'frankenstien', 'john sm', 'गी', '1984'
  ] loop
    times := '{}';
    for i in 1..3 loop
      started := clock_timestamp();
      answer := public.suggest_books(words);
      times := times || round(extract(epoch from clock_timestamp() - started) * 1000, 1);
    end loop;
    raise notice '% | first % ms | then % ms | % | %', rpad(words, 14), lpad(times[1]::text, 7),
      lpad(least(times[2], times[3])::text, 6), jsonb_array_length(answer),
      (select string_agg(left(b ->> 'title', 28), ' / ') from jsonb_array_elements(answer) b);
    assert not exists (
      select from jsonb_array_elements(answer) b
      join public.book_filters f on f.book_id = (b ->> 'id')::integer where f.is_adult
    ), 'an adult book is suggested';
  end loop;
end $$;
reset role;
