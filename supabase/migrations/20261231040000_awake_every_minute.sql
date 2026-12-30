-- Two minutes were too long. Just before the next run, the first search for "history"
-- took up to 5 seconds, and shortly after a run 1 second. The job takes about 0.6
-- seconds. The same name changes the job and does not add a second one.
do $$
begin
  -- The test database in CI does not have pg_cron.
  if exists (select from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('keep-search-awake', '* * * * *', 'select public.keep_search_awake()');
  end if;
end;
$$;
