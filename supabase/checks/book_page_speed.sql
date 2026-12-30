-- What the page of a book asks, as a visitor, for 40 random books. Each question is a
-- first one for its book, so this shows how long a first visitor waits.
select pg_size_pretty(pg_total_relation_size('public.most_read_by_kind')) as most_read_by_kind,
  (select count(*) from public.most_read_by_kind) as kinds;
create temporary table some_books as
  select b.id, b.language, b.primary_genre,
    coalesce(width_bucket(f.writer_year::integer, array[500, 1500, 1700, 1800, 1900]), -1) as lived,
    (select min(c.person_id) from public.book_people c where c.book_id = b.id and c.role = 'author') as author
  from public.books b join public.book_filters f on f.book_id = b.id
  where not f.is_adult and b.primary_genre is not null
  order by random() limit 40;
grant select on some_books to anon;
set role anon;
do $$
declare
  book record;
  started timestamptz;
  opened numeric[] := '{}';
  more numeric[] := '{}';
  kinds numeric[] := '{}';
  alive numeric[] := '{}';
  answer jsonb;
begin
  for book in select * from some_books loop
    started := clock_timestamp();
    perform public.open_book(book.id);
    opened := opened || extract(epoch from clock_timestamp() - started) * 1000;
    started := clock_timestamp();
    perform public.more_by(book.author::integer, book.id);
    more := more || extract(epoch from clock_timestamp() - started) * 1000;
    started := clock_timestamp();
    answer := public.most_read_of_kind(book.primary_genre, book.language, book.lived)
      || public.most_read_of_kind(book.primary_genre, book.language);
    kinds := kinds || extract(epoch from clock_timestamp() - started) * 1000;
    assert not exists (
      select from jsonb_array_elements(answer) b
      join public.book_filters f on f.book_id = (b ->> 'id')::integer where f.is_adult
    ), 'an adult book is similar';
  end loop;
  for i in 1..5 loop
    started := clock_timestamp();
    perform public.writers_alive(page_size => 150);
    alive := alive || extract(epoch from clock_timestamp() - started) * 1000;
  end loop;
  raise notice 'open_book:         middle % ms, slowest % ms',
    (select round(percentile_cont(0.5) within group (order by x)::numeric, 1) from unnest(opened) x), (select round(max(x), 1) from unnest(opened) x);
  raise notice 'more_by:           middle % ms, slowest % ms',
    (select round(percentile_cont(0.5) within group (order by x)::numeric, 1) from unnest(more) x), (select round(max(x), 1) from unnest(more) x);
  raise notice 'most_read_of_kind: middle % ms, slowest % ms',
    (select round(percentile_cont(0.5) within group (order by x)::numeric, 1) from unnest(kinds) x), (select round(max(x), 1) from unnest(kinds) x);
  raise notice '150 writers:       first % ms, then % ms', round(alive[1], 1), round(alive[5], 1);
end $$;
reset role;
-- The writer with the most books is the hardest question.
\timing on
select c.person_id as busiest, count(*) as books from public.book_people c where c.role = 'author'
  group by 1 order by 2 desc limit 1 \gset
select :books as books_of_the_busiest_writer, jsonb_array_length(public.more_by(:busiest, 0)) as shown;
\timing off
