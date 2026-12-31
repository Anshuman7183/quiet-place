-- The books for the search by meaning: those with a summary, one edition of each, and
-- no adult books, because nobody asked for those with a description.
select distinct on (coalesce(e.work, b.id)) b.id, b.title,
  coalesce((
    select string_agg(p.name, ', ' order by p.id)
    from public.book_people w join public.people p on p.id = w.person_id
    where w.book_id = b.id
  ), '') as writers,
  b.summary
from public.books b
join public.book_filters f on f.book_id = b.id
left join public.editions e on e.book_id = b.id
where b.summary is not null and not f.is_adult
order by coalesce(e.work, b.id), e.place;
