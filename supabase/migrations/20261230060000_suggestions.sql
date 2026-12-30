-- While somebody types, the last word is only the beginning of a word: "sherl". The
-- search knows whole words, so it corrected "sherl" to something that looks similar.
-- This adds a question of its own for the suggestions. The search does not change.

-- The 20,000 most read books with the words of their title and writers. Most
-- suggestions come from here, because short beginnings such as "an" fit thousands of
-- books, and only the most read ones are shown. It is filled anew after each load.
create table public.most_read_books (
  book_id integer primary key,
  popularity integer not null,
  words tsvector not null -- as they are written, with "the" and all endings
);
alter table public.most_read_books enable row level security;
grant select on public.most_read_books to anon, authenticated;
grant select, insert, delete, maintain on public.most_read_books to pipeline;
create policy "Anyone can read the most read books" on public.most_read_books
  for select to anon, authenticated using (true);
create policy "The pipeline manages the most read books" on public.most_read_books
  for all to pipeline using (true) with check (true);

-- "Alice's Adventures" becomes {alice,s,adventures}.
create function public.words_of(text text) returns text[]
language sql stable set search_path = ''
as $$ select array_remove(regexp_split_to_array(public.plain(text), '[^[:alnum:]]+'), '') $$;

create function public.refresh_most_read_books(how_many integer default 20000) returns void
language sql set search_path = ''
as $$
  delete from public.most_read_books;
  insert into public.most_read_books
  select top.book_id, top.popularity, array_to_tsvector(public.words_of(
    b.title || ' ' || coalesce((
      select string_agg(p.name, ' ')
      from public.book_people c join public.people p on p.id = c.person_id
      where c.book_id = b.id and c.role <> 'other'
    ), '')
  ))
  from (
    select f.book_id, f.popularity from public.book_filters f
    where not f.is_adult
    order by f.popularity desc, f.book_id
    limit how_many
  ) top
  join public.books b on b.id = top.book_id;
$$;
revoke execute on function public.refresh_most_read_books from public;
grant execute on function public.refresh_most_read_books to pipeline;
select public.refresh_most_read_books();
analyze public.most_read_books;

-- Up to 6 books with all these words in the title or the writers, where the last word
-- may be unfinished. The most read ones come first, and adult books never come.
create function public.suggest_books(query text) returns jsonb
language plpgsql stable set search_path = ''
set jit = off
set plan_cache_mode = force_custom_plan
as $$
#variable_conflict use_column
declare
  most constant integer := 6;
  typed constant text[] := public.words_of(left(suggest_books.query, 100));
  last_word constant text := typed[cardinality(typed)];
  first_words constant text[] := typed[:cardinality(typed) - 1];
  -- Words are only letters and digits, so quotes are all they need.
  beginning constant text := quote_literal(last_word) || ':*';
  wanted tsquery;
  ending tsquery;
  found integer[];
begin
  if last_word is null then
    return '[]';
  end if;

  select (string_agg(quote_literal(word) || ' & ', '') || beginning)::tsquery into wanted
  from unnest(first_words) as word;
  wanted := coalesce(wanted, beginning::tsquery);
  found := array(
    select m.book_id from public.most_read_books m
    where m.words @@ wanted
    order by m.popularity desc, m.book_id
    limit most
  );

  -- Fewer than 6: look at all books too. Their lists of words have no "the" and no
  -- endings: "prejudice" is there as "prejudic". So if nothing begins with the last
  -- word as it is typed, try it without its ending. Not before, because "frankens"
  -- would become "franken".
  foreach ending in array array[
    (beginning || 'A')::tsquery, to_tsquery('english', beginning || 'A')
  ] loop
    exit when cardinality(found) = most;
    wanted := plainto_tsquery('english', array_to_string(first_words, ' '));
    -- A common word such as "and" is in no list, so only the words before it count.
    if to_tsvector('english', last_word) <> '' then
      wanted := wanted && ending;
    end if;
    continue when numnode(wanted) = 0;
    found := found || array(
      select f.book_id
      from public.book_search s join public.book_filters f on f.book_id = s.book_id
      where s.search_words @@ wanted
        and ts_filter(s.search_words, '{a}') @@ wanted -- not only in the subjects
        and not f.is_adult and f.book_id <> all (found)
      order by f.popularity desc, f.book_id
      limit most - cardinality(found)
    );
    exit when found <> '{}';
  end loop;

  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', b.id,
      'title', b.title,
      -- As in a search: the authors, or else the editors or the translators.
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
      'primary_genre', b.primary_genre
    ) order by place), '[]')
    from unnest(found) with ordinality as f(book_id, place)
    join public.books b on b.id = f.book_id
  );
end;
$$;
revoke execute on function public.suggest_books, public.words_of from public;
grant execute on function public.suggest_books, public.words_of to anon, authenticated, pipeline;
notify pgrst, 'reload schema';
