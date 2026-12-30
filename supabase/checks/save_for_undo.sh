#!/usr/bin/env bash
# Before corrections: saves what corrections.csv and new-rules.csv don't hold, to undo a
# mistake. These are the whole rows of the books that leave, and the genres, language and
# mark of every book, and the words for searching of the adult books. Only reads. The address of the database is in LIVE_DB_URL.
set -euo pipefail
ids=$(tail -n +2 pipeline/src/quiet_place_pipeline/removed_books.csv | cut -d, -f1 | paste -sd,)
[[ "$ids" =~ ^[0-9,]+$ ]]
mkdir -p undo
save() {
  psql "$LIVE_DB_URL" --no-psqlrc --quiet --set ON_ERROR_STOP=1 \
    --command "copy ($2) to stdout with (format csv, header)" > "undo/$1.csv"
}
save books "select * from public.books where id in ($ids)"
save book_filters "select * from public.book_filters where book_id in ($ids)"
save book_people "select * from public.book_people where book_id in ($ids)"
save people "select * from public.people where id in
  (select person_id from public.book_people where book_id in ($ids))"
save all_books "select f.book_id, b.primary_genre, f.genres, f.language, f.is_adult
  from public.book_filters f join public.books b on b.id = f.book_id order by 1"
save adult_books "select s.* from public.book_search s join public.book_filters f on f.book_id = s.book_id
  where f.is_adult"
wc -l undo/*.csv
