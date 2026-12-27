-- CI only: proves who can read and write after the migrations have run.
-- Any failed assert stops psql with an error.

do $$
declare
  t text;
  r text;
begin
  -- Row-level security is on for every table.
  for t in select tablename from pg_tables where schemaname = 'public' loop
    assert (select relrowsecurity from pg_class where oid = ('public.' || t)::regclass),
      t || ': row-level security is off';

    -- The public roles hold no right except SELECT, and none on pipeline_runs.
    foreach r in array array['anon', 'authenticated'] loop
      assert not has_table_privilege(r, 'public.' || t,
        'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER'),
        r || ' can change ' || t;
      assert has_table_privilege(r, 'public.' || t, 'SELECT') = (t <> 'pipeline_runs'),
        r || ' has the wrong read access on ' || t;
    end loop;
  end loop;
end $$;

-- The pipeline can write. This also exercises identity columns and halfvec.
begin;
set local role pipeline;
insert into public.genres values ('test', 'Test');
insert into public.people values (7, 'Test Person', -10, 50, 'Person, Test');
insert into public.books
  (id, title, language, rights, host_reason, primary_genre, search_text, embedding)
  values (1, 'Frankenstein', 'en', 'Test', 'Test', 'test', 'frankenstein test person',
    array_fill(0.5::real, array[384])::extensions.halfvec(384));
insert into public.book_people select 1, id, 'author' from public.people;
insert into public.book_genres values (1, 'test');
insert into public.book_popularity values (1, 10);
insert into public.pipeline_runs (name) values ('test');
do $$
begin
  create table public.hack ();
  raise exception 'the pipeline can create tables';
exception when insufficient_privilege then null;
end $$;

-- The public can read those rows, but not pipeline_runs.
set local role anon;
do $$
begin
  assert (select count(*) from public.books) = 1, 'anon cannot read books';
  assert (select count(*) from public.book_people) = 1, 'anon cannot read book_people';
  assert (select authors from public.search_books('frankenstien')) = array['Test Person'],
    'anon cannot search, or a spelling mistake finds nothing';
  assert (select count(*) from public.search_books('frankenstein', 'en', 'test')) = 1,
    'the language and genre filters hide a book that fits';
  assert (select count(*) from public.search_books('frankenstein', 'fr')) = 0,
    'the language filter does nothing';
  assert (select count(*) from public.search_books('frankenstein', only_readable => true)) = 0,
    'the readable filter does nothing';
  assert (select count(*) from public.search_books('frankenstein', page => 2)) = 0,
    'page 2 repeats page 1';
  begin
    perform 1 from public.pipeline_runs;
    raise exception 'anon can read pipeline_runs';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.genres values ('hack', 'Hack');
    raise exception 'anon can write';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;

-- A readable book must have a book file.
do $$
begin
  insert into public.books (id, title, language, rights, host_reason, host_status)
    values (2, 'Test', 'en', 'Test', 'Test', 'readable');
  raise exception 'a readable book without a file was accepted';
exception when check_violation then null;
end $$;

select 'access checks passed' as result;
