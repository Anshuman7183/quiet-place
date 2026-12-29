-- "history" is in 80,000 of 230,000 books. To find them, the search read nearly
-- the whole table book_search, 74 MB. After a quiet hour that took the small free
-- machine 4 seconds, and a visitor's search is stopped after 3.
--
-- So the most common words now have their list of books ready. It is what an index
-- at the end of a book does: look up the word, get the pages.
create table public.common_words (
  word text collate "C" primary key, -- as in book_search: "histori" for "history"
  in_title integer[] not null, -- books with the word in the title or a name
  elsewhere integer[] not null -- books with the word only in the subjects
);
alter table public.common_words enable row level security;
grant select on public.common_words to anon, authenticated;
grant select, insert, update, delete on public.common_words to pipeline;
create policy "Anyone can read the common words" on public.common_words
  for select to anon, authenticated using (true);
create policy "The pipeline manages the common words" on public.common_words
  for all to pipeline using (true) with check (true);

-- The pipeline calls this after each load. A word in fewer books than this does
-- not need a list, because then the search only reads a small part of the table.
create function public.refresh_common_words(at_least integer default 2000) returns void
language sql set search_path = ''
as $$
  with common as materialized (
    select word from ts_stat('select search_words from public.book_search') where ndoc >= at_least
  ),
  found as (
    select w.lexeme as word,
      coalesce(array_agg(s.book_id order by s.book_id) filter (where 'A' = any (w.weights)), '{}')
        as in_title,
      coalesce(array_agg(s.book_id order by s.book_id) filter (where 'A' <> all (w.weights)), '{}')
        as elsewhere
    from public.book_search s
    cross join lateral unnest(s.search_words) as w(lexeme, positions, weights)
    join common c on c.word = w.lexeme
    group by w.lexeme
  ),
  gone as (
    delete from public.common_words old
    where not exists (select from common c where c.word = old.word)
  )
  insert into public.common_words as old select word, in_title, elsewhere from found
  on conflict (word) do update set in_title = excluded.in_title, elsewhere = excluded.elsewhere
    where (old.in_title, old.elsewhere) is distinct from (excluded.in_title, excluded.elsewhere);
$$;
revoke execute on function public.refresh_common_words from public;
grant execute on function public.refresh_common_words to pipeline;
select public.refresh_common_words();
analyze public.common_words;

-- Every book that fits the words. Only the part "Every word is common" is new.
-- 1. Books with all words in the title, the names or the subjects. Word endings
--    may differ. Books with the words in the title or the names fit best.
-- 2. With fewer than 20 of those, also books with nearly the same words. They
--    are marked, so that the site never shows them as if they matched.
-- 3. If the search has only common words, such as "the", books with exactly
--    that title.
create or replace function public.find_matches(query text)
returns table (book_id integer, fit real, is_similar boolean)
language plpgsql stable rows 5000 set search_path = ''
as $$
declare
  wanted text := left(public.plain(btrim(query)), 100);
  exact_query tsquery := websearch_to_tsquery('english'::regconfig, wanted);
  -- Only letters and digits: "--of the!" becomes "of the".
  words text := btrim(regexp_replace(wanted, '[^[:alnum:]]+', ' ', 'g'));
  stems text[] := tsvector_to_array(to_tsvector('english'::regconfig, wanted));
  similar_query tsquery;
  found_books integer;
begin
  if length(words) < 2 then
    return;
  end if;

  -- True if there is no word to look up: "of the", or "-holmes", which asks for
  -- every book without that word.
  if querytree(exact_query) in ('', 'T') then
    return query
      select b.id, 1::real, false
      from public.books b
      -- The same condition as the index books_common_title_idx, so that it is used.
      where to_tsvector('english'::regconfig, b.title) = ''::tsvector
        and btrim(regexp_replace(lower(b.title), '[^[:alnum:]]+', ' ', 'g')) = words;
    return;
  end if;

  -- Every word is common, and the search only asks for all of them. A search with
  -- quotes, "or" or a minus sign looks different here: 'art' & !'war'.
  if exact_query::text ~ '^''\w+''( & ''\w+'')*$' and cardinality(stems) = (
    select count(*) from public.common_words c where c.word = any (stems)
  ) then
    return query
      select found.id, (case when bool_and(found.is_in_title) then 1 else 0.5 end)::real, false
      from public.common_words c
      cross join lateral (
        select unnest(c.in_title), true union all select unnest(c.elsewhere), false
      ) as found(id, is_in_title)
      where c.word = any (stems)
      group by found.id
      having count(*) = cardinality(stems);
  else
    return query
      select s.book_id,
        (case when ts_filter(s.search_words, '{a}') @@ exact_query then 1 else 0.5 end)::real,
        false
      from public.book_search s
      where s.search_words @@ exact_query;
  end if;
  get diagnostics found_books = row_count;
  if found_books >= 20 then
    return;
  end if;

  -- "jane austin" becomes "(jane:A | janes:A) & (austin:A | austen:A)". The A means
  -- only titles and names. With subjects too, "harry potter" found war posters.
  select to_tsquery('english'::regconfig, string_agg(
    '(' || array_to_string(w.word || w.others, ':A | ') || ':A)', ' & ' order by w.place
  ))
  into similar_query
  from (
    select s.word, s.place, public.close_words(s.word) as others
    from regexp_split_to_table(words, ' ') with ordinality as s(word, place)
    where to_tsvector('english'::regconfig, s.word) <> ''::tsvector
  ) w
  having bool_or(w.others <> '{}');

  return query
    select s.book_id, 1::real, true
    from public.book_search s
    where s.search_words @@ similar_query and not s.search_words @@ exact_query
    limit 2000;
end;
$$;

-- If the machine is slow for once, a visitor gets the books a little later and not
-- an error. Other requests keep Supabase's limit of 3 seconds.
-- https://docs.postgrest.org/en/stable/references/transactions.html
alter function public.search_catalogue set statement_timeout = '8s';
alter function public.search_books set statement_timeout = '8s';
notify pgrst, 'reload schema';
