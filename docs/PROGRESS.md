# Progress

**Now: books that open the wrong scan.** Work is on the branch `fix-wrong-scans` in pull request [5](https://github.com/Anshuman7183/quiet-place/pull/5).

Stages 1, 2 and 2B and the clean-up of summaries are finished and on `main` (pull requests [1](https://github.com/Anshuman7183/quiet-place/pull/1), [2](https://github.com/Anshuman7183/quiet-place/pull/2), [3](https://github.com/Anshuman7183/quiet-place/pull/3) and [4](https://github.com/Anshuman7183/quiet-place/pull/4)). The site is live at https://quiet-place-eight.vercel.app and the AI service at https://quiet-place-ai.onrender.com.

## The live catalogue, 29 December 2026

- 230,326 books: 78,576 from Project Gutenberg and 151,750 from Open Library, as links to scans at the Internet Archive
- 55,455 may be hosted later, 174,871 are link-only, 0 can be read here yet
- 82,545 books have a summary: 77,177 from Project Gutenberg and 5,368 from Open Library
- The whole database takes about 370 MB of the free 500 MB. It was 249.6 MB before Stage 2B
- The weekly Gutenberg update runs on Mondays. GitHub started the first one on 28 December at 13:31 UTC, 9 hours after its planned time, and it passed. After the merge of Stage 2B it was started once by hand, and it works with the new tables

## Wrong scans and books that came out later

The live catalogue is still unchanged. [All 639 books](reviews/wrong-scans.md) are listed for a look.

- [x] All 151,750 books from Open Library compared with the title and creator of their scan. 578 open another book: 129 have another scan that fits, 449 have none
- [x] 61 books came out after 1930, such as "Summerhill". Each has its real year and how we know it
- [x] Both rules are in the pipeline with tests, so the next load does the same
- [x] Rehearsal on a copy of the live database: only these 639 books change, and a second run finds nothing left to do. After it there are 229,816 books, and the database there takes 373 MB
- [x] The health check waits about 4 minutes. In its first real run the AI service answered 502 six times and was awake after 104 seconds
- [ ] The owner says yes to the change in the live database
- [ ] Live change, then a check of the site
- [ ] The owner says "merge"

## Wrong summaries from Open Library

- [x] The rule is in the pipeline, with tests that use real wrong examples
- [x] Rehearsal: only summaries change, no other row
- [x] The owner says yes to the change in the live database
- [x] Live change on 29 December: 1,268 summaries removed, then 79 and 2 more after reading. 5,368 of 6,717 stay
- [x] 100 random summaries read next to their titles. None belonged to another book, but 5 only described a single copy, such as its binding. The limit was 3, so all notes of that kind were looked up and removed
- [x] Another 100 read: 2 wrong, removed too
- [x] The owner says yes to the merge, and the two temporary steps are out of `catalogue.yml`

## Stage 2B

The new catalogue is in the live database and the new website is live since 29 December 2026. [The new books](reviews/stage-2b.md) are listed for a look.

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
- [x] Merged on 29 December 2026

## For later stages

- Embeddings for all 230,326 books would take about 175 MB and don't fit next to this catalogue. Stage 7 has to choose which books get one.
- `search_books` only exists for the website from before Stage 2B. Remove it with a new migration.

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
