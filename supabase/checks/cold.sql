-- Why is the first broad search after a quiet spell slow? Reads only.
set statement_timeout = '120s';
select name, setting, unit from pg_settings where name in
  ('shared_buffers', 'effective_cache_size', 'work_mem', 'random_page_cost', 'track_io_timing',
   'effective_io_concurrency', 'max_parallel_workers_per_gather', 'jit', 'server_version');
select string_agg(name || ' ' || default_version, ', ' order by name) as extensions
from pg_available_extensions
where name in ('pg_prewarm', 'pg_cron', 'pg_buffercache', 'rum', 'btree_gin', 'intarray', 'pg_stat_statements');
\timing on
\echo first
explain (analyze, buffers)
  select s.book_id, ts_filter(s.search_words, '{a}') @@ websearch_to_tsquery('english', 'art')
  from public.book_search s where s.search_words @@ websearch_to_tsquery('english', 'art');
\echo again
explain (analyze, buffers)
  select s.book_id, ts_filter(s.search_words, '{a}') @@ websearch_to_tsquery('english', 'art')
  from public.book_search s where s.search_words @@ websearch_to_tsquery('english', 'art');
\echo whole search, history
explain (analyze, buffers) select * from public.search_books('history');
explain (analyze, buffers) select * from public.search_books('history');
\echo the join with popularity
explain (analyze, buffers) select sum(popularity) from public.book_popularity p join public.book_search s using (book_id);
