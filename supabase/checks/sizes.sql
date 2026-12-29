-- What is in the database.
select count(*) as books,
  count(*) filter (where host_status = 'eligible') as eligible,
  count(*) filter (where host_status = 'link_only') as link_only,
  count(*) filter (where host_status = 'readable') as readable,
  (select count(*) from public.people) as people
from public.books;

-- The size of every table and index, largest first.
select c.relname as name,
  case c.relkind when 'r' then 'table' else 'index' end as kind,
  round(case c.relkind when 'r' then pg_table_size(c.oid) else pg_relation_size(c.oid) end
    / 1048576.0, 1) as mb
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'i')
order by mb desc;

select round(sum(pg_total_relation_size(c.oid)) / 1048576.0, 1) as catalogue_mb,
  round(pg_database_size(current_database()) / 1048576.0, 1) as whole_database_mb
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind = 'r';

-- Old copies of changed rows. After the clean-up their room is used for new rows.
select relname as name, n_live_tup as rows, n_dead_tup as old_copies,
  to_char(greatest(last_autovacuum, last_vacuum), 'HH24:MI') as cleaned_at_utc
from pg_stat_user_tables
where schemaname = 'public' and n_live_tup > 1000
order by rows desc;

-- Settings that decide how a search is run.
select name, setting, unit from pg_settings
where name in ('shared_buffers', 'effective_cache_size', 'random_page_cost', 'work_mem',
  'max_parallel_workers_per_gather');
