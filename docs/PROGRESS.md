# Progress

**Current stage: 2, Catalogue.** The code is on `main` ([pull request 1](https://github.com/Anshuman7183/quiet-place/pull/1)), the live Supabase database holds the full catalogue, and the site is live at https://quiet-place-eight.vercel.app. The AI service is live at https://quiet-place-ai.onrender.com. Stages 1 and 2 stay open until the site's home page can show its status.

## Done

- A. Gutenberg's rules noted, both files downloaded once and kept in the cache
- B. Pipeline: `uv run quiet-place-pipeline catalogue`, with `--dry-run` and `--limit`
- C. 21 genres, with 0.4% of books in "Other"
- D. Copyright decision for every book, with tests. Everyone who wrote any of the words must pass, and people born at least 200 years ago pass
- E. Search function. Rehearsed with the full catalogue on a throwaway Postgres: 218 MB
- Live database loaded on 28 December 2026: 78,576 books (55,455 eligible, 23,121 link-only) and 36,799 people. With the search table, the catalogue takes 238.1 MB and the whole database 249.4 MB
- F. Health check: passed for the website and the AI service on 28 December 2026. Weekly update: written, but not yet run on its schedule
- G. `/catalogue` page, live with the real catalogue. Pages and searches loaded in 0.3 to 0.6 seconds from India on 28 December 2026
- Fixed on 28 December 2026: searches made only of common words or signs ("the", "!!!") ran into the 3-second limit. They now take about 1 ms inside the database, and `supabase/checks/search_rules.sql` tests them.
- Fixed on 28 December 2026: searches with many matches ("history", "tion", "bo") ran into the same limit. Search now has its own small table and a limit. The 31 searches in `supabase/checks/search.sql` each took under 400 ms inside the live database, measured right after the table was built. Still open: after 7 quiet minutes the first broad search ("art") took 2.9 seconds on the live page, and 0.35 seconds when repeated. That is close to the 3-second limit. The likely cause is reading from disk, which is not confirmed
- Vercel, on the Hobby plan: root directory `apps/web`, with `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `ENABLE_EXPERIMENTAL_COREPACK=1`. The repository variables `SITE_URL` and `AI_SERVICE_URL` are set
- Render, set up from `render.yaml`: the AI service answers and reads the database

## Next

1. Add `NEXT_PUBLIC_AI_SERVICE_URL` in Vercel, then merge this branch. The merge rebuilds the site and gives the AI service its list of allowed sites
2. Check the live pages, then report on Stages 1 and 2

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
