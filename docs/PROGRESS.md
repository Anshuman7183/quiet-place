# Progress

**Current stage: 2, Catalogue**, on the branch `stage-2-catalogue` ([pull request 1](https://github.com/Anshuman7183/quiet-place/pull/1)).

Stage 1 is built, but its account steps were never finished: no Supabase project is connected, and nothing is deployed. Stage 2 needs them too, so they are done here.

## Done

- A. Gutenberg's rules noted, both files downloaded once and kept in the cache
- B. Pipeline: `uv run quiet-place-pipeline catalogue`, with `--dry-run` and `--limit`
- C. 21 genres, with 0.4% of books in "Other"
- D. Copyright decision for every book, with tests
- E. Search function. Rehearsed with the full catalogue on a throwaway Postgres: 218 MB
- F. Weekly update and health check, written but not yet run on a schedule
- G. `/catalogue` page, seen only with stand-in data so far

## Next

1. Owner: create the Supabase project and add the secret `SUPABASE_DB_URL`
2. Run the migrations: `gh workflow run migrate.yml --ref stage-2-catalogue`
3. Owner: give the role `pipeline` a password and add the secret `PIPELINE_DB_URL`
4. Load the live database: add the label "load catalogue" to the pull request
5. Deploy to Vercel, then Render, then connect the two
6. Set the repository variables `SITE_URL` and `AI_SERVICE_URL` for the health check
7. Measure size and search on the live database, and check the live pages

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
- 298 eligible books have an introduction or another part by someone who does not pass the copyright rule.
