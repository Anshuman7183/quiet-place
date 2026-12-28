# Progress

**Current stage: 2B, a bigger library.** Work is on the branch `stage-2b-bigger-library`.

Stages 1 and 2 are finished and on `main` (pull requests [1](https://github.com/Anshuman7183/quiet-place/pull/1) and [2](https://github.com/Anshuman7183/quiet-place/pull/2)). The site is live at https://quiet-place-eight.vercel.app and the AI service at https://quiet-place-ai.onrender.com.

## The live catalogue, 28 December 2026

- 78,576 books from Project Gutenberg: 55,455 may be hosted later, 23,121 are link-only, 0 can be read here yet
- The whole database takes 249.6 MB of the free 500 MB
- The weekly update runs on Mondays. GitHub started the first one on 28 December at 13:31 UTC, 9 hours after its planned time, and it passed

## Stage 2B

- [ ] A. Bug fixes: filters without words, unrelated results, wrong main genres, slow first search
- [ ] B. Open Library: rules, choice of about 150,000 books, access check
- [ ] C. Size: stop before 400 MB, and keep the weekly Gutenberg job away from the new books
- [ ] D. Comics, rare books, "More free comics" page
- [ ] E. 15 new genres and the Famous Books collection
- [ ] F. Filters with counts
- [ ] G. Book page with summaries

**Waits for the owner:** the mix of new books with 100 random titles, the list of Famous Books, and the openly licensed comics. Nothing of these goes live before the owner says yes.

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
