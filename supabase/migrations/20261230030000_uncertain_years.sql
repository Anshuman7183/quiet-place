-- Plato and Chaucer are on the line of years too. "about" says that the years of a writer
-- are not certain, and the pages write "about" before them.
create or replace function public.writers_alive(
  year integer default null, page integer default 1, page_size integer default 60
)
returns jsonb
language sql stable set search_path = '' set jit = off
as $$
  with books_of_writers as (
    -- A writer can have one entry from each source, with the same name and years.
    select p.name, p.birth_year, p.death_year, p.years_are_guess, p.id, f.book_id, f.popularity
    from public.people p
    join public.book_people c on c.person_id = p.id and c.role = 'author'
    join public.book_filters f on f.book_id = c.book_id and not f.is_adult
    -- Shorter and longer lives are mistakes in the catalogues.
    where p.death_year - p.birth_year between 12 and 110
      and (year is null or year between p.birth_year and p.death_year)
  ),
  writers as (
    select w.name, w.birth_year, w.death_year,
      count(distinct w.book_id) as books,
      -- One source that is certain is enough.
      bool_and(w.years_are_guess) as about,
      max(w.popularity) as popularity,
      (array_agg(w.id order by w.popularity desc, w.book_id))[1] as id,
      (array_agg(w.book_id order by w.popularity desc, w.book_id))[1] as book_id
    from books_of_writers w
    group by w.name, w.birth_year, w.death_year
  ),
  this_page as (
    select w.*, b.title, b.primary_genre
    from writers w
    join public.books b on b.id = w.book_id
    order by w.popularity desc, w.id
    limit least(greatest(page_size, 1), 150)
    offset (greatest(page, 1) - 1)::bigint * least(greatest(page_size, 1), 150)
  )
  select jsonb_build_object(
    'total', (select count(*) from writers),
    'writers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'birth', t.birth_year, 'death', t.death_year,
        'about', t.about,
        'books', t.books,
        'book', jsonb_build_object('id', t.book_id, 'title', t.title, 'genre', t.primary_genre)
      ) order by t.popularity desc, t.id)
      from this_page t
    ), '[]')
  );
$$;
