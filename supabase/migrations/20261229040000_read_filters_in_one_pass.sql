-- Supabase tells Postgres that jumping to a single row costs hardly more than
-- reading on. So for "history" it fetched 80,000 rows of book_filters one by one,
-- which took 438 ms. With Postgres's normal value it reads the small table once.
alter function public.search_catalogue set random_page_cost = 4;
notify pgrst, 'reload schema';
