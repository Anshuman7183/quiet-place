#!/usr/bin/env bash
# CI only: turns an empty Postgres into a copy of our database, without data.
set -euo pipefail
export PGDATABASE=postgres
cd "$(dirname "$0")/.."

run() { psql --no-psqlrc --set ON_ERROR_STOP=1 --quiet "$@"; }

run --file checks/setup.sql
for file in migrations/*.sql; do
  echo "Running $file"
  run --username project_owner --file "$file"
done
run --command "alter role pipeline with login"
