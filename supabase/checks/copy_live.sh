#!/usr/bin/env bash
# Rehearsal only: fills the throwaway database with a copy of the live one, so that
# a repair can be tried on the real books. It only reads from the live database.
# LIVE_DB_URL is the live one, and the PG... variables are the throwaway one.
set -euo pipefail

run() { psql --no-psqlrc --set ON_ERROR_STOP=1 --quiet "$@"; }

# The tables and columns are those of the live database. The throwaway one may have
# newer ones, and fills them with their defaults. The two left out hold no books.
tables=$(run "$LIVE_DB_URL" --tuples-only --no-align --command \
  "select tablename from pg_tables where schemaname = 'public'
    and tablename not in ('pipeline_runs', 'questions_for_google')")
for table in $tables; do
  # Postgres fills generated columns by itself.
  columns=$(run "$LIVE_DB_URL" --tuples-only --no-align --command "select string_agg(quote_ident(attname), ', ' order by attnum)
    from pg_attribute where attrelid = 'public.$table'::regclass
      and attnum > 0 and not attisdropped and attgenerated = ''")
  # "replica" skips the foreign keys, because the tables come in any order.
  run "$LIVE_DB_URL" --command "set default_transaction_read_only = on" \
    --command "copy (select $columns from public.$table) to stdout" |
    run --command "set session_replication_role = replica" \
      --command "copy public.$table ($columns) from stdin"
  echo "$table: $(run --tuples-only --no-align --command "select count(*) from public.$table") rows"
done
run --command "vacuum analyze"

# To compare with later. In files, because the repair stops if the database is too big.
for table in books people book_people book_filters book_search; do
  run --command "\\copy (select * from public.$table) to 'before-$table.tsv'"
done
