-- The top 5 for six real searches, as a visitor and with Supabase's 3-second limit.
set role anon;
set statement_timeout = '3s';
\timing on
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('sherlock holmes') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('jane austin') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('bhagavad gita') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('tagore') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('frankenstien') limit 5;
select id, left(title, 60) as title, authors[1] as author, popularity from public.search_books('poems about death') limit 5;
