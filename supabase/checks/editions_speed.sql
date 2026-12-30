-- What the editions cost, and which books the rule puts together, on the real library.
select count(*) as books, count(distinct work) as works, max(place) as most_editions,
  pg_size_pretty(pg_total_relation_size('public.editions')) as size,
  count(*) filter (where place > 1) as cards_less
from public.editions;

-- The same searches as before, and with one card for each book.
set role anon;
set statement_timeout = '60s';
do $$
declare
  call text;
  started timestamptz;
  way text;
  best numeric;
  times text;
  answer jsonb;
begin
  foreach call in array array[
    '''frankenstein''', '''hamlet''', '''shakespeare''', '''sherlock holmes''', '''history''', '''fiction''',
    '''art''', '''the''', '''jane austin''', '''harry potter''', '''atomic habits''', '',
    'sort => ''title''', 'page => 100', 'genres => ''{poetry}''', 'languages => ''{fr}''',
    'famous => true, sort => ''most-read'''
  ] loop
    times := '';
    foreach way in array array['search_catalogue', 'search_books'] loop
      best := null;
      for i in 1..3 loop
        started := clock_timestamp();
        execute format('select public.%s(%s)', way, call) into answer;
        best := least(best, extract(epoch from clock_timestamp() - started) * 1000);
      end loop;
      times := times || lpad(round(best)::text, 6) || ' ms';
    end loop;
    raise notice '% | before, now: % | % books, % not shown, % similar | %', rpad(call, 34), times,
      answer ->> 'total', answer ->> 'spare', answer ->> 'similar', left(answer #>> '{books,0,title}', 50);
  end loop;
end $$;
\timing on
select public.suggest_books('frankens') -> 0 ->> 'title' as frankens;
select jsonb_array_length(public.suggest_books('an')) as an;
select public.surprise() as surprise;
select jsonb_array_length(public.open_book(1524) -> 'other_editions') as other_hamlets;
\timing off
reset role;

\pset format unaligned
\pset tuples_only on
\echo 'EXAMPLES, titles written in different ways'
select string_agg(coalesce(b.print_year::text, '-') || ' ' || left(b.title, 90), E'\n    ' order by e.place)
from public.editions e join public.books b on b.id = e.book_id
group by e.work having count(distinct public.plain(b.title)) > 1
order by md5(e.work::text) limit 70;
\echo 'EXAMPLES, the same title'
select (select string_agg(p.name, ', ') from public.book_people c join public.people p on p.id = c.person_id
    where c.book_id = e.work and c.role = 'author') || ': '
  || string_agg(coalesce(b.print_year::text, '-') || ' ' || left(b.title, 70), ' / ' order by e.place)
from public.editions e join public.books b on b.id = e.book_id
group by e.work having count(distinct public.plain(b.title)) = 1
order by md5(e.work::text) limit 40;
\echo 'EXAMPLES, the most editions'
select count(*) || ' ' || min(b.title) || ' (' || min(b.language) || ')'
from public.editions e join public.books b on b.id = e.book_id
group by e.work order by count(*) desc limit 25;
\pset tuples_only off
\pset format aligned
