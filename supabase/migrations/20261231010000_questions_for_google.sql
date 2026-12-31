-- Google answers only a limited number of questions a day for free. The website runs on
-- many small servers that don't know of each other, so they count here together. This
-- keeps one number and nothing about books, prices or visitors.
create table public.questions_for_google (
  day date primary key,
  asked integer not null
);
alter table public.questions_for_google enable row level security; -- and nobody has a policy

-- Counts one more question. False if today's are used up. Google starts a new day at
-- midnight in California, and its limit is reported as 1,000.
create function public.may_ask_google() returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  most constant integer := 800;
  today constant date := (now() at time zone 'America/Los_Angeles')::date;
  number integer;
begin
  delete from public.questions_for_google where day < today;
  insert into public.questions_for_google as q values (today, 1)
    on conflict (day) do update set asked = q.asked + 1 where q.asked < most
    returning asked into number;
  return number is not null;
end;
$$;
revoke execute on function public.may_ask_google from public;
grant execute on function public.may_ask_google to anon;
notify pgrst, 'reload schema';
