-- A row must show the same books as the search with the same filters. This reads only,
-- so it can also run on a copy of the real library.
do $$
declare
  row_call text;
  search_call text;
  shown jsonb;
  expected jsonb;
begin
  for row_call, search_call in values
    ('', ''),
    ('famous => true', 'famous => true'),
    ('oldest => true', 'sort => ''oldest'''),
    ('genre => ''novels''', 'genres => ''{novels}'''),
    ('genre => ''poetry''', 'genres => ''{poetry}'''),
    ('genre => ''comics-and-cartoons''', 'genres => ''{comics-and-cartoons}'''),
    ('genre => ''poetry'', oldest => true', 'genres => ''{poetry}'', sort => ''oldest'''),
    ('genre => ''adult''', 'genres => ''{adult}'''),
    ('genre => ''drama'', famous => true', 'genres => ''{drama}'', famous => true'),
    ('language => ''fr''', 'languages => ''{fr}'''),
    ('language => ''en'', oldest => true', 'languages => ''{en}'', sort => ''oldest'''),
    ('genre => ''nothing''', 'genres => ''{nothing}''')
  loop
    execute format('select public.top_books(%s)',
      concat_ws(', ', nullif(row_call, ''), 'how_many => 20')) into shown;
    execute format('select public.search_books(%s) -> ''books''',
      case when search_call like '%sort%' then search_call
        else concat_ws(', ', nullif(search_call, ''), 'sort => ''most-read''') end) into expected;
    assert (select coalesce(jsonb_agg(b -> 'id'), '[]') from jsonb_array_elements(shown) b)
      = (select coalesce(jsonb_agg(b -> 'id'), '[]') from jsonb_array_elements(expected) b),
      'a row differs from the search: ' || row_call;
  end loop;
  assert not exists (
    select from jsonb_array_elements(public.top_books(how_many => 100, without_adult => true)) b
    join public.book_filters f on f.book_id = (b ->> 'id')::integer where f.is_adult
  ), 'the home page shows an adult book';
end $$;
select 'top book checks passed' as result;

set role anon;
\timing on
select jsonb_array_length(public.top_books(how_many => 23)) as shelf;
select jsonb_array_length(public.top_books('comics-and-cartoons')) as comics;
select jsonb_array_length(public.top_books(language => 'fr', how_many => 40)) as french;
select jsonb_array_length(public.top_books('poetry', oldest => true)) as oldest_poetry;
\timing off
reset role;
