-- "Walk through time" read most of the catalogue for one year. On this small machine that
-- took up to 27 seconds. So each writer now has one short line with everything it needs.
-- It is filled after each load, like the lists of common words.
create table public.writers (
  id integer primary key, -- the person with the most read book
  birth_year smallint not null,
  death_year smallint not null,
  about boolean not null, -- the years are not certain
  books integer not null,
  popularity integer not null, -- of the most read book
  book_id integer not null -- the most read book
);
alter table public.writers enable row level security;
grant select on public.writers to anon, authenticated;
grant select, insert, delete, maintain on public.writers to pipeline;
create policy "Anyone can read the writers" on public.writers
  for select to anon, authenticated using (true);
create policy "The pipeline manages the writers" on public.writers
  for all to pipeline using (true) with check (true);

create function public.refresh_writers() returns void
language sql set search_path = ''
as $$
  delete from public.writers;
  -- A writer can have one entry from each source, with the same name and years.
  insert into public.writers
  select (array_agg(p.id order by f.popularity desc, f.book_id))[1],
    p.birth_year, p.death_year,
    bool_and(p.years_are_guess), -- one source that is certain is enough
    count(distinct f.book_id), max(f.popularity),
    (array_agg(f.book_id order by f.popularity desc, f.book_id))[1]
  from public.people p
  join public.book_people c on c.person_id = p.id and c.role = 'author'
  join public.book_filters f on f.book_id = c.book_id and not f.is_adult
  -- Shorter and longer lives are mistakes in the catalogues.
  where p.death_year - p.birth_year between 12 and 110
  group by p.name, p.birth_year, p.death_year;
$$;
revoke execute on function public.refresh_writers from public;
grant execute on function public.refresh_writers to pipeline;
select public.refresh_writers();
analyze public.writers;

-- The same answer as before, but from the short lines.
create or replace function public.writers_alive(
  year integer default null, page integer default 1, page_size integer default 60
)
returns jsonb
language sql stable set search_path = '' set statement_timeout = '8s'
as $$
  with this_page as (
    select * from public.writers w
    where year is null or year between w.birth_year and w.death_year
    order by w.popularity desc, w.id
    limit least(greatest(page_size, 1), 150)
    offset (greatest(page, 1) - 1)::bigint * least(greatest(page_size, 1), 150)
  )
  select jsonb_build_object(
    'total', (
      select count(*) from public.writers w
      where year is null or year between w.birth_year and w.death_year
    ),
    'writers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', p.name, 'birth', t.birth_year, 'death', t.death_year,
        'about', t.about, 'books', t.books,
        'book', jsonb_build_object('id', b.id, 'title', b.title, 'genre', b.primary_genre)
      ) order by t.popularity desc, t.id)
      from this_page t
      join public.people p on p.id = t.id
      join public.books b on b.id = t.book_id
    ), '[]')
  );
$$;
