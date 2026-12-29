-- The very first broad searches after a rest, as a visitor. Run this before
-- anything else touches the database.
set role anon;
set statement_timeout = '60s';
\timing on
select 'history' as first_search, public.search_catalogue('history') ->> 'total' as books;
select 'art' as second_search, public.search_catalogue('art') ->> 'total' as books;
\timing off
