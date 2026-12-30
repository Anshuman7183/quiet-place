-- The first visit to a book took 2 to 9 seconds, and sometimes failed. For a few
-- similar books the page asked the big search up to four times, which also counts the
-- whole catalogue. These are small questions of their own. The search does not change.

-- For each genre, language and time: the 40 most read books, filled after each load.
create table public.most_read_by_kind (
  genre smallint not null, -- genres.number
  language text not null,
  lived smallint not null, -- 0 to 5, as in "When the writer lived", or -1 for any time
  books integer[] not null, -- the most read first
  primary key (genre, language, lived)
);
alter table public.most_read_by_kind enable row level security;
grant select on public.most_read_by_kind to anon, authenticated;
grant select, insert, delete, maintain on public.most_read_by_kind to pipeline;
create policy "Anyone can read the most read books of a kind" on public.most_read_by_kind
  for select to anon, authenticated using (true);
create policy "The pipeline manages the most read books of a kind" on public.most_read_by_kind
  for all to pipeline using (true) with check (true);

create function public.refresh_most_read_by_kind() returns void
language sql set search_path = '' set work_mem = '64MB'
as $$
  delete from public.most_read_by_kind;
  insert into public.most_read_by_kind
  select genre, language, lived, array_agg(book_id order by place)
  from (
    select g.number as genre, f.language, l.lived, f.book_id,
      row_number() over (
        partition by g.number, f.language, l.lived order by f.popularity desc, f.book_id
      ) as place
    from public.book_filters f
    join public.genres g on f.genres & (1::bigint << g.number) <> 0
    -- Each book counts for its time, if we know it, and for any time.
    cross join lateral (
      select -1 as lived
      union all
      select width_bucket(f.writer_year::integer, array[500, 1500, 1700, 1800, 1900])
      where f.writer_year is not null
    ) l
    where not f.is_adult
  ) ranked
  where place <= 40
  group by genre, language, lived;
$$;
revoke execute on function public.refresh_most_read_by_kind from public;
grant execute on function public.refresh_most_read_by_kind to pipeline;
select public.refresh_most_read_by_kind();
analyze public.most_read_by_kind;

-- What a card shows of these books, in this order, with the authors as in a search.
create function public.list_books(ids integer[]) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id,
    'title', b.title,
    'authors', (
      select coalesce(jsonb_agg(
        case c.role when 'author' then p.name else p.name || ' (' || c.role || ')' end
        order by p.name
      ), '[]')
      from public.book_people c join public.people p on p.id = c.person_id
      where c.book_id = b.id and c.role = (
        select min(first.role) from public.book_people first -- in ABC order
        where first.book_id = b.id and first.role in ('author', 'translator', 'editor')
      )
    ),
    'language', b.language,
    'primary_genre', b.primary_genre
  ) order by wanted.place), '[]')
  from unnest(ids[:100]) with ordinality as wanted(book_id, place)
  join public.books b on b.id = wanted.book_id;
$$;

-- The most read books of one kind. An adult book is never there.
create function public.most_read_of_kind(
  genre text, language text, lived integer default -1
) returns jsonb
language sql stable set search_path = ''
as $$
  select public.list_books((
    select k.books from public.most_read_by_kind k
    where k.genre = (select g.number from public.genres g where g.id = most_read_of_kind.genre)
      and k.language = most_read_of_kind.language and k.lived = most_read_of_kind.lived
  ));
$$;

-- The 12 most read books somebody wrote, without this one and without adult books.
create function public.more_by(person integer, without integer) returns jsonb
language sql stable set search_path = ''
as $$
  select public.list_books(array(
    select f.book_id
    from public.book_people c join public.book_filters f on f.book_id = c.book_id
    where c.person_id = person and c.role = 'author'
      and not f.is_adult and f.book_id <> without
    order by f.popularity desc, f.book_id
    limit 12
  ));
$$;

-- All that the page of a book needs before it can show the book, in one answer.
create function public.open_book(wanted integer) returns jsonb
language sql stable set search_path = ''
as $$
  select public.read_book(wanted) || jsonb_build_object(
    'persons', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'role', c.role, 'birth_year', p.birth_year,
        'death_year', p.death_year, 'years_are_guess', p.years_are_guess
      ) order by p.name), '[]')
      from public.book_people c join public.people p on p.id = c.person_id
      where c.book_id = wanted
    ),
    'genre_names', (
      select coalesce(jsonb_object_agg(g.id, g.name), '{}')
      from public.genres g join public.book_filters f on f.book_id = wanted
      where f.genres & (1::bigint << g.number) <> 0
    )
  );
$$;

revoke execute on function public.list_books, public.most_read_of_kind, public.more_by,
  public.open_book from public;
grant execute on function public.list_books, public.most_read_of_kind, public.more_by,
  public.open_book to anon, authenticated, pipeline;
notify pgrst, 'reload schema';
