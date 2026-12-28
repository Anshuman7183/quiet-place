-- Fix: searches such as "the", "of the" and "!!!" took over 3 seconds and then
-- failed. Postgres leaves common words out of an exact search, so nothing was
-- found, and the similar-spelling search then compared "the" with every book.

-- The few books whose whole title is common words.
create index books_common_title_idx on public.books (id)
  where to_tsvector('english'::regconfig, title) = ''::tsvector;

-- Loads pg_trgm. Without it, Postgres does not know the spelling setting that
-- the function below changes, and refuses it.
select extensions.show_limit();

-- Search by title, author and subject, 20 books at a time.
--
-- 1. Find books that contain every word (word endings may differ).
-- 2. If that gives fewer than 20, also find titles and names that look similar,
--    which catches spelling mistakes. Common words are left out of this step.
-- 3. If the search has only common words, find books with exactly that title.
-- 4. Sort by how well a book matches, with a small bonus for popular books.
create or replace function public.search_books(
  query text,
  in_language text default null,
  in_genre text default null,
  only_readable boolean default false,
  page integer default 1
)
returns table (
  id integer,
  title text,
  authors text[],
  language text,
  primary_genre text,
  host_status text,
  popularity integer
)
language plpgsql
stable
set search_path = ''
set pg_trgm.word_similarity_threshold = 0.5
as $$
declare
  wanted text := left(lower(extensions.unaccent(btrim(query))), 100);
  exact_query tsquery := websearch_to_tsquery('english'::regconfig, wanted);
  -- Only letters and digits: "--of the!" becomes "of the".
  words text := btrim(regexp_replace(wanted, '[^[:alnum:]]+', ' ', 'g'));
  -- True if the exact search has no word to look up: "of the", or "-holmes",
  -- which asks for every book without that word.
  only_common boolean := querytree(exact_query) in ('', 'T');
  rare_words text;
  use_similar boolean := false;
begin
  if length(wanted) < 2 or words = '' then
    return;
  end if;

  if not only_common then
    select count(*) < 20 into use_similar
    from (select from public.books b where b.search_words @@ exact_query limit 20) enough;

    select string_agg(w.word, ' ' order by w.place) into rare_words
    from regexp_split_to_table(words, ' ') with ordinality as w(word, place)
    where to_tsvector('english'::regconfig, w.word) <> ''::tsvector;
  end if;

  return query
  with matches as (
    select b.id,
      case when ts_filter(b.search_words, '{a}') @@ exact_query then 1.0 else 0.5 end as fit
    from public.books b
    where not only_common and b.search_words @@ exact_query
    union all
    select b.id, extensions.word_similarity(rare_words, b.search_text)
    from public.books b
    where use_similar and b.search_text operator(extensions.%>) rare_words
    union all
    select b.id, 1.0
    from public.books b
    where only_common
      -- The same condition as the small index above, so that Postgres uses it.
      and to_tsvector('english'::regconfig, b.title) = ''::tsvector
      and btrim(regexp_replace(lower(b.title), '[^[:alnum:]]+', ' ', 'g')) = words
  ),
  best as (
    select m.id, max(m.fit) as fit from matches m group by m.id
  ),
  top as (
    select b.id, b.title, b.language, b.primary_genre, b.host_status, p.popularity,
      best.fit + 0.2 * log(p.popularity + 1) as score
    from best
    join public.books b on b.id = best.id
    join public.book_popularity p on p.book_id = best.id
    where (in_language is null or b.language = in_language)
      and (not only_readable or b.host_status = 'readable')
      and (in_genre is null or exists (
        select from public.book_genres g where g.book_id = b.id and g.genre_id = in_genre
      ))
    order by score desc, b.id
    limit 20 offset (greatest(page, 1) - 1) * 20
  )
  select t.id, t.title,
    -- The authors. A book without one shows its editors or its translators.
    array(
      select case bp.role when 'author' then p.name else p.name || ' (' || bp.role || ')' end
      from public.book_people bp
      join public.people p on p.id = bp.person_id
      where bp.book_id = t.id and bp.role = (
        select min(first.role) from public.book_people first -- in ABC order
        where first.book_id = t.id and first.role in ('author', 'translator', 'editor')
      )
      order by p.name
    ),
    t.language, t.primary_genre, t.host_status, t.popularity
  from top t
  order by t.score desc, t.id;
end;
$$;
