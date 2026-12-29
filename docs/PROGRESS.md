# Progress

**Current stage: 2B, a bigger library.** Work is on the branch `stage-2b-bigger-library`.

Stages 1 and 2 are finished and on `main` (pull requests [1](https://github.com/Anshuman7183/quiet-place/pull/1) and [2](https://github.com/Anshuman7183/quiet-place/pull/2)). The site is live at https://quiet-place-eight.vercel.app and the AI service at https://quiet-place-ai.onrender.com.

## The live catalogue, 29 December 2026

- 230,326 books: 78,576 from Project Gutenberg and 151,750 from Open Library, as links to scans at the Internet Archive
- 55,455 may be hosted later, 174,871 are link-only, 0 can be read here yet
- The whole database takes 367.8 MB of the free 500 MB. It was 249.6 MB before this stage
- The weekly Gutenberg update runs on Mondays. GitHub started the first one on 28 December at 13:31 UTC, 9 hours after its planned time, and it passed

## Stage 2B

Everything is built and rehearsed, and the new catalogue is in the live database since 29 December 2026. The website for it is only in the preview until the merge. [The new books](reviews/stage-2b.md) are listed for a look.

- [x] A. Bug fixes, each with a test: filters without words, unrelated results, wrong main genres. The slow first search needed four changes to the database, see below
- [x] B. Open Library: 151,750 books chosen from 1,198,734 works with an open scan. 300 of 300 random links open without logging in
- [x] C. Size: 358 MB in the rehearsal with 230,326 books, after a weekly update. A load stops at 400 MB, and the weekly Gutenberg job cannot touch the new books
- [x] D. Early comics, rare books, page "More free comics". Openly licensed comics come in Stage 4B
- [x] E. 37 genres and the Famous Books collection, 313 books
- [x] F. Filters with counts
- [x] G. Book page with summaries
- [x] Robots rules: no searches, filters or book pages for robots until Stage 4
- [x] The reviewer approves the direction. The 13 missing Famous Books are added
- [x] Owner says yes to the live load, and to 1,742 Indian-language books without a subject. The rehearsal with them passed on 29 December
- [x] Live load on 29 December: new structure, Gutenberg again, clean-up of old rows, then Open Library
- [x] Every repeated search takes less than 400 ms inside the live database. "history" is the slowest with 378 ms
- [x] The first search after a quiet hour. At first five broad searches in a row failed. Now none fails, and the slowest took 3 seconds. The job that keeps the search awake stays
- [x] Report sent, pull request ready
- [ ] The owner says "merge"

**The merge must come before Monday 4 January 2027.** The weekly job on `main` does not know the new tables, so it fails until the merge. It would change nothing.

## For later stages

- Embeddings for all 230,326 books would take about 175 MB and don't fit next to this catalogue. Stage 7 has to choose which books get one.
- After the merge, start the weekly job once by hand, to see it work with the new tables before Monday.
- `search_books` only exists for the website from before Stage 2B. Remove it with a new migration after the merge.

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
