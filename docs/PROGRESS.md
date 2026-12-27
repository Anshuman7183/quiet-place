# Progress

**Current stage: 2, Catalogue**, on the branch `stage-2-catalogue` ([pull request 1](https://github.com/Anshuman7183/quiet-place/pull/1)).

Stage 1 is built. Its account steps are being finished here, because Stage 2 needs them too. The live Supabase database holds the full catalogue. Nothing is deployed yet.

## Done

- A. Gutenberg's rules noted, both files downloaded once and kept in the cache
- B. Pipeline: `uv run quiet-place-pipeline catalogue`, with `--dry-run` and `--limit`
- C. 21 genres, with 0.4% of books in "Other"
- D. Copyright decision for every book, with tests. Everyone who wrote any of the words must pass, and people born at least 200 years ago pass
- E. Search function. Rehearsed with the full catalogue on a throwaway Postgres: 218 MB
- Live database loaded on 28 December 2026: 78,576 books (55,455 eligible, 23,121 link-only) and 36,799 people. The catalogue takes 219.6 MB, the whole database 230.8 MB. Six test searches take 2 to 35 ms inside the database
- F. Weekly update and health check, written but not yet run on a schedule
- G. `/catalogue` page, seen only with stand-in data so far

## Next

1. Owner: change the Supabase database password to a generated one, and update the secret `SUPABASE_DB_URL`. The last few characters of the old one were in a public log for a few minutes. The log is deleted, and the job can no longer print them
2. Deploy to Vercel, then Render, then connect the two
3. Set the repository variables `SITE_URL` and `AI_SERVICE_URL`, and run the health check once
4. Check the live pages, then report on Stages 1 and 2

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
