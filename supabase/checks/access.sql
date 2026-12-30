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

    -- The public roles hold no right except SELECT, and none on two tables.
    foreach r in array array['anon', 'authenticated'] loop
      assert not has_table_privilege(r, 'public.' || t,
        'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER'),
        r || ' can change ' || t;
      assert has_table_privilege(r, 'public.' || t, 'SELECT') 
        = (t not in ('pipeline_runs', 'questions_for_google')),
        r || ' has the wrong read access on ' || t;
    end loop;
  end loop;
end $$;

-- The pipeline can write. This also exercises identity columns and halfvec.
begin;
set local role pipeline;
insert into public.genres values ('test', 'Test', 1);
insert into public.people values (7, 'Test Person', -10, 50, 'Person, Test');
insert into public.books (id, title, language, rights, host_reason, primary_genre, embedding)
  select id, 'Frankenstein', 'en', 'Test', 'Test', 'test',
    array_fill(0.5::real, array[384])::extensions.halfvec(384)
  from generate_series(1, 3) id;
insert into public.book_people select b.id, p.id, 'author' from public.books b, public.people p;
insert into public.book_filters (genres, book_id, popularity, has_summary, language)
  select 2, id, 10, false, 'en' from public.books;
insert into public.book_search
  select id, setweight(to_tsvector('english', 'frankenstein test person'), 'A') from public.books;
select public.refresh_search_tables();
select public.refresh_editions();
select public.refresh_most_read_books();
select public.refresh_most_read_by_kind();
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
  assert (select count(*) from public.books) = 3, 'anon cannot read books';
  assert (select count(*) from public.book_people) = 3, 'anon cannot read book_people';
  assert public.search_catalogue('frankenstien') -> 'books' -> 0 -> 'authors' = '["Test Person"]',
    'anon cannot search, or a spelling mistake finds nothing';
  assert public.search_catalogue('frankenstein', adult => true) ->> 'total' = '3',
    'anon cannot ask for adult books';
  assert public.suggest_books('franken') -> 0 ->> 'title' = 'Frankenstein',
    'anon gets no suggestions';
  assert public.search_books('frankenstein') -> 'books' -> 0 ->> 'editions' = '3',
    'anon cannot search with editions';
  assert jsonb_array_length(public.top_books()) > 0, 'anon gets no rows of books';
  assert public.surprise() between 1 and 3, 'anon gets no surprise';
  assert public.may_ask_google(), 'anon cannot count a question for Google';
  assert public.open_book(1) ->> 'title' = 'Frankenstein', 'anon cannot open a book';
  assert public.read_book(1) ->> 'title' = 'Frankenstein', 'anon cannot read the page of a book';
  begin
    perform 1 from public.pipeline_runs;
    raise exception 'anon can read pipeline_runs';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.refresh_search_tables();
    raise exception 'anon can change the known words';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.refresh_common_words();
    raise exception 'anon can change the common words';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.refresh_writers();
    raise exception 'anon can change the writers';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.refresh_editions();
    raise exception 'anon can change the editions';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.questions_for_google;
    raise exception 'anon can read the questions for Google';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.refresh_most_read_books();
    raise exception 'anon can change the most read books';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.refresh_most_read_by_kind();
    raise exception 'anon can change the most read books of a kind';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.keep_search_awake();
    raise exception 'anon can start the job that keeps the search awake';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.genres values ('hack', 'Hack', 9);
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

-- A book from Open Library is always a link to a scan.
do $$
begin
  insert into public.books (id, title, language, print_year, scan_id, host_status, content_revision)
    values (1000000001, 'Test', 'en', 1900, 'scan', 'eligible', '1');
  raise exception 'a book from Open Library may be hosted';
exception when check_violation then null;
end $$;
do $$
begin
  insert into public.books (id, title, language) values (1000000001, 'Test', 'en');
  raise exception 'a book from Open Library without a scan was accepted';
exception when check_violation then null;
end $$;

select 'access checks passed' as result;
