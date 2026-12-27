# Progress

**Current stage: 2, Catalogue**, on the branch `stage-2-catalogue` ([pull request 1](https://github.com/Anshuman7183/quiet-place/pull/1)).

Stage 1 is built. Its account steps are being finished here, because Stage 2 needs them too. The Supabase project is connected and has the tables, but no books yet. Nothing is deployed yet.

## Done

- A. Gutenberg's rules noted, both files downloaded once and kept in the cache
- B. Pipeline: `uv run quiet-place-pipeline catalogue`, with `--dry-run` and `--limit`
- C. 21 genres, with 0.4% of books in "Other"
- D. Copyright decision for every book, with tests. Everyone who wrote any of the words must pass, and people born at least 200 years ago pass
- E. Search function. Rehearsed with the full catalogue on a throwaway Postgres: 218 MB
- F. Weekly update and health check, written but not yet run on a schedule
- G. `/catalogue` page, seen only with stand-in data so far

## Next

1. Owner: give the role `pipeline` a password and add the secret `PIPELINE_DB_URL`
2. Load the live database: add the label "load catalogue" to the pull request
3. Deploy to Vercel, then Render, then connect the two
4. Set the repository variables `SITE_URL` and `AI_SERVICE_URL`, and run the health check once
5. Measure size and search on the live database, and check the live pages

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
