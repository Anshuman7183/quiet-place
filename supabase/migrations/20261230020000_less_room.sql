-- The website from before Stage 2B used this. Nothing does any more.
drop function public.search_books;

-- Each load fills these two small tables anew, and Postgres keeps the room of the old
-- rows, 12 MB. With this right the pipeline can give it back. It is a right to tidy up,
-- not to change the tables.
grant maintain on public.common_words, public.book_kinds to pipeline;
