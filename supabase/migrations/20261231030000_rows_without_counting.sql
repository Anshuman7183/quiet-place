-- For each row of books, the home page and the pages of a genre or a language asked
-- the big search, which also counts the whole catalogue. Vercel asks for all these
-- pages at once when it builds the site, and the small machine was so busy that a
-- visitor's search took 10 seconds. A row now has a small question of its own.

-- The most read books, or the oldest ones. In the same order as in the search, with
-- one edition of each book and without adult books.
create function public.top_books(
  genre text default null, -- null means any
  language text default null,
  famous boolean default false,
  oldest boolean default false,
  how_many integer default 12
) returns jsonb
language sql stable set search_path = ''
-- As long as a search: on a busy machine a late row is better than none.
set statement_timeout = '8s'
as $$
  select public.list_books(array(
    with wanted as materialized (
      -- All bits, if any genre will do.
      select case when top_books.genre is null then -1 else (
        select 1::bigint << g.number from public.genres g where g.id = top_books.genre
      ) end as genres
    )
    select f.book_id
    from public.book_filters f, wanted
    where not f.is_adult
      and f.genres & wanted.genres <> 0
      and (top_books.language is null or f.language = top_books.language)
      and (not top_books.famous or f.is_famous)
      -- Of the editions that fit, only the first one. They all have the same language.
      and not exists (
        select from public.editions this
        join public.editions other on other.work = this.work and other.place < this.place
        join public.book_filters o on o.book_id = other.book_id
        where this.book_id = f.book_id
          and o.genres & wanted.genres <> 0
          and (not top_books.famous or o.is_famous)
      )
    order by case when top_books.oldest then f.writer_year end, f.popularity desc, f.book_id
    limit least(how_many, 100)
  ));
$$;
revoke execute on function public.top_books from public;
grant execute on function public.top_books to anon, authenticated, pipeline;

-- The site will use search_books, so that is what stays awake.
create or replace function public.keep_search_awake() returns void
language plpgsql set search_path = ''
as $$
begin
  perform public.search_books('history');
  perform public.search_books('art');
end;
$$;
notify pgrst, 'reload schema';
