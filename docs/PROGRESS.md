# Progress

**Current stage: 2B, a bigger library.** Work is on the branch `stage-2b-bigger-library`.

Stages 1 and 2 are finished and on `main` (pull requests [1](https://github.com/Anshuman7183/quiet-place/pull/1) and [2](https://github.com/Anshuman7183/quiet-place/pull/2)). The site is live at https://quiet-place-eight.vercel.app and the AI service at https://quiet-place-ai.onrender.com.

## The live catalogue, 28 December 2026

- 78,576 books from Project Gutenberg: 55,455 may be hosted later, 23,121 are link-only, 0 can be read here yet
- The whole database takes 249.6 MB of the free 500 MB
- The weekly update runs on Mondays. GitHub started the first one on 28 December at 13:31 UTC, 9 hours after its planned time, and it passed

## Stage 2B

Everything is built and rehearsed on a throwaway database. **Nothing of it is live yet.** The owner first looks at [the new books](reviews/stage-2b.md) and says yes.

- [x] A. Bug fixes, each with a test: filters without words, unrelated results, wrong main genres. For the slow first search there is a possible fix, a job that keeps the search awake. Only the live database can show whether it helps
- [x] B. Open Library: 151,750 books chosen from 1,198,734 works with an open scan. 300 of 300 random links open without logging in
- [x] C. Size: 358 MB in the rehearsal with 230,326 books, after a weekly update. A load stops at 400 MB, and the weekly Gutenberg job cannot touch the new books
- [x] D. Early comics, rare books, page "More free comics". Openly licensed comics wait for the owner
- [x] E. 37 genres and the Famous Books collection, 313 books
- [x] F. Filters with counts
- [x] G. Book page with summaries
- [x] Robots rules: no searches, filters or book pages for robots until Stage 4
- [x] The reviewer approves the direction. The 13 missing Famous Books are added
- [x] Owner says yes to the live load, and to 1,742 Indian-language books without a subject. The rehearsal with them passed on 29 December
- [ ] Live: run the new migration, load Gutenberg again, wait for the clean-up of old rows, load Open Library
- [ ] Measure on the live database: size, search times, first search after a quiet hour
- [ ] Try the job that keeps the search awake: add it as a new migration (it is `20261229010000_keep_search_awake.sql` in commit `26845d0`), measure again, and keep it only if it clearly helps
- [ ] Report, pull request ready, "merge"

**The live load and the merge belong on the same day, before Monday 4 January 2027.** The weekly job on `main` does not know the new tables, so after the live migration it would fail until the merge. It would change nothing.

## For later stages

- Embeddings for all 230,326 books would take about 175 MB and don't fit next to this catalogue. Stage 7 has to choose which books get one.
- `search_books` only exists for the website from before Stage 2B. Remove it with a new migration after the merge.

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
