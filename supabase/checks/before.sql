-- Rehearsal only: reads the files from copy_live.sh, to compare the live books with
-- what a repair made of them.
create schema before;
create table before.books (like public.books);
create table before.people (like public.people);
create table before.book_people (like public.book_people);
create table before.book_filters (like public.book_filters);
create table before.book_search (like public.book_search);
\copy before.books from 'before-books.tsv'
\copy before.people from 'before-people.tsv'
\copy before.book_people from 'before-book_people.tsv'
\copy before.book_filters from 'before-book_filters.tsv'
\copy before.book_search from 'before-book_search.tsv'
analyze;
