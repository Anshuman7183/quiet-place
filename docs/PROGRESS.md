# Progress

**Current stage: 2B, a bigger library.** Work is on the branch `stage-2b-bigger-library`.

Stages 1 and 2 are finished and on `main` (pull requests [1](https://github.com/Anshuman7183/quiet-place/pull/1) and [2](https://github.com/Anshuman7183/quiet-place/pull/2)). The site is live at https://quiet-place-eight.vercel.app and the AI service at https://quiet-place-ai.onrender.com.

## The live catalogue, 28 December 2026

- 78,576 books from Project Gutenberg: 55,455 may be hosted later, 23,121 are link-only, 0 can be read here yet
- The whole database takes 249.6 MB of the free 500 MB
- The weekly update runs on Mondays. GitHub started the first one on 28 December at 13:31 UTC, 9 hours after its planned time, and it passed

## Stage 2B

Everything is built and rehearsed on a throwaway database. **Nothing of it is live yet.** The owner first looks at [the new books](reviews/stage-2b.md) and says yes.

- [x] A. Bug fixes, each with a test: filters without words, unrelated results, wrong main genres. The fix for the slow first search is written, but only the live database can prove it
- [x] B. Open Library: 150,000 books chosen from 1,198,734 works with an open scan. 300 of 300 random links open without logging in
- [x] C. Size: 347 MB in the rehearsal with 228,576 books. A load stops at 400 MB, and the weekly Gutenberg job cannot touch the new books
- [x] D. Early comics, rare books, page "More free comics". Openly licensed comics wait for the owner
- [x] E. 37 genres and the Famous Books collection
- [x] F. Filters with counts
- [x] G. Book page with summaries
- [ ] Owner says yes to the mix, the Famous Books and the load
- [ ] Live: run the two new migrations, load Gutenberg again, wait for the clean-up of old rows, load Open Library
- [ ] Measure on the live database: size, search times, first search after a quiet hour
- [ ] Report, pull request ready, "merge"

**Between the live migration and the merge** the weekly job on `main` would fail without harm, because it does not know the new tables. Its next start is Monday 4 January 2027.

## For later stages

- Embeddings for all 228,576 books would take about 175 MB and don't fit next to this catalogue. Stage 7 has to choose which books get one.
- `search_books` only exists for the website from before Stage 2B. Remove it with a new migration after the merge.

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
