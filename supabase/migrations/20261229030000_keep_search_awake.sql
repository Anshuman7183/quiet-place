-- The free machine has little memory, and it moves what nobody uses to its slow
-- disk. After a quiet hour the first search has to wait for that. So the database
-- reads the small tables that every search needs once every two minutes.
create function public.keep_search_awake() returns void
language plpgsql set search_path = ''
as $$
begin
  perform public.search_catalogue('history');
  perform public.search_catalogue('art');
end;
$$;
revoke execute on function public.keep_search_awake from public;

-- https://supabase.com/docs/guides/cron/install
-- The test database in CI does not have pg_cron, and works without it.
do $$
begin
  if not exists (select from pg_available_extensions where name = 'pg_cron') then
    raise notice 'pg_cron is not available, so nothing keeps the search awake';
    return;
  end if;
  create extension if not exists pg_cron with schema pg_catalog;
  grant usage on schema cron to postgres;
  grant all privileges on all tables in schema cron to postgres;
  perform cron.schedule('keep-search-awake', '*/2 * * * *', 'select public.keep_search_awake()');
  -- The list of past runs is not cleaned up on its own.
  perform cron.schedule('clean-up-cron', '15 3 * * *',
    'delete from cron.job_run_details where end_time < now() - interval ''1 day''');
end;
$$;
