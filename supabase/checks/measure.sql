-- Temporary: why broad searches are slow, and what each possible fix would cost.
set statement_timeout = '120s';
set pg_trgm.word_similarity_threshold = 0.5;
set search_path = public, extensions;
\echo === books: main part, long values, average bytes per column
select round(pg_relation_size('books') / 1048576.0, 1) as main_mb,
  round((pg_table_size('books') - pg_relation_size('books')) / 1048576.0, 1) as long_values_mb;
select round(avg(pg_column_size(summary))) as summary, round(avg(pg_column_size(search_words))) as search_words,
  round(avg(pg_column_size(search_text))) as search_text, round(avg(pg_column_size(search_subjects))) as subjects from books;

\echo === 8 KB pages that each search touches today
create function pg_temp.pages(words text) returns text language plpgsql as $$
declare plan jsonb;
begin
  execute format('explain (analyze, buffers, format json) select * from public.search_books(%L)', words) into plan;
  return format('%s pages, %s ms', (plan->0->'Plan'->>'Shared Hit Blocks')::int + (plan->0->'Plan'->>'Shared Read Blocks')::int,
    plan->0->>'Execution Time');
end $$;
select w as search, pg_temp.pages(w) from unnest(array['man','art','history','fiction','tion','ster','volu','charles dikens','jane austin','frankenstien']) w;

\echo === Trial: a small search table
create table trial as select id as book_id, language, host_status, search_text, search_words from books;
alter table trial add primary key (book_id);
create index trial_words on trial using gin (search_words);
create index trial_text on trial using gin (search_text gin_trgm_ops);
vacuum analyze trial;
select c.relname, round(pg_relation_size(c.oid) / 1048576.0, 1) as mb from pg_class c where c.relname like 'trial%';

\echo === Trial: the table of distinct words
create table trial_terms as select distinct word from books, regexp_split_to_table(search_text, '[^[:alnum:]]+') word where length(word) >= 4;
create index trial_terms_idx on trial_terms using gin (word gin_trgm_ops);
select count(*) as words, round(pg_relation_size('trial_terms') / 1048576.0, 1) as mb,
  round(pg_relation_size('trial_terms_idx') / 1048576.0, 1) as index_mb from trial_terms;

\echo === Similar step on the small table: matches, time, and whether a limit of 1000 keeps the best 3
do $$
declare w text; n int; s timestamptz; t1 numeric; t2 numeric; b1 int[]; b2 int[]; e int;
begin
  foreach w in array array['tion','ster','ation','stor','volu','jane austin','frankenstien','pride prejudise','histroy england',
    'wiliam shakespeare','charles dikens','alice wonderlnad','frankenstein mary shelly','histery','shakespere','jon smith','geogre washington','william jhonson'] loop
    s := clock_timestamp();
    select count(*), (array_agg(book_id order by score desc))[1:3] into n, b1 from (
      select book_id, word_similarity(w, search_text) + 0.2 * log(popularity + 1) as score
      from trial join book_popularity using (book_id) where search_text %> w) x;
    t1 := extract(epoch from clock_timestamp() - s) * 1000; s := clock_timestamp();
    select (array_agg(book_id order by score desc))[1:3] into b2 from (
      select book_id, sim + 0.2 * log(popularity + 1) as score
      from (select book_id, word_similarity(w, search_text) as sim from trial where search_text %> w limit 1000) y
      join book_popularity using (book_id)) x;
    t2 := extract(epoch from clock_timestamp() - s) * 1000;
    raise notice '% | % similar | all % ms % | limit 1000 % ms % %', rpad(w, 24), lpad(n::text, 6), round(t1), b1, round(t2), b2,
      case when b1 = b2 then '' else 'DIFFERENT' end;
  end loop;
end $$;

\echo === Exact step on the small table
do $$
declare w text; n int; s timestamptz; t1 numeric; ids int[]; q tsquery;
begin
  foreach w in array array['man','art','history','fiction','ed'] loop
    q := websearch_to_tsquery('english', w); s := clock_timestamp();
    select max(c), array_agg(book_id order by score desc) into n, ids from (
      select book_id, count(*) over () as c, case when ts_filter(search_words, '{a}') @@ q then 1.0 else 0.5 end + 0.2 * log(popularity + 1) as score
      from trial join book_popularity using (book_id) where search_words @@ q order by score desc limit 20) x;
    t1 := extract(epoch from clock_timestamp() - s) * 1000;
    raise notice '% | % exact | % ms | %', rpad(w, 10), n, round(t1), ids[1:3];
  end loop;
end $$;
