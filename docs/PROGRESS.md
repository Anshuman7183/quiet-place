# Progress

**Now: reading books on our own site**, on the branch `read-in-site` ([pull request 10](https://github.com/Anshuman7183/quiet-place/pull/10)). Stage 4 is live.

Stages 1, 2 and 2B, the clean-up of summaries and the repair of wrong scans are finished and on `main` (pull requests [1](https://github.com/Anshuman7183/quiet-place/pull/1), [2](https://github.com/Anshuman7183/quiet-place/pull/2), [3](https://github.com/Anshuman7183/quiet-place/pull/3), [4](https://github.com/Anshuman7183/quiet-place/pull/4) and [5](https://github.com/Anshuman7183/quiet-place/pull/5)). The site is live at https://quiet-place-eight.vercel.app and the AI service at https://quiet-place-ai.onrender.com.

## Read books inside Quiet Place

- [x] Scans in the Internet Archive's own reader. 20 random ones were tested: all open and turn pages
- [x] Our own reader for the books of Project Gutenberg that pass the copyright rule
- [x] Four kinds of light, text settings, chapters, the place in each book, and "Continue reading"
- [x] Unit tests for the cleaning, browser and axe tests for the reader
- [x] 40 real books tested on the PC: all open, the first words after about 2 seconds, the longest (the Bible) complete after 38. No Hindi one, because Project Gutenberg has none in our catalogue
- [ ] The owner says "merge"

## Stage 4, part 3: my shelf, surprise me, editions, shops

- [x] My shelf: saved in the browser, no account, with undo and a count in the header
- [x] Surprise me: one of the 1,000 most read books, never an adult book
- [x] Several editions: one card, and the others on the book page. 3,248 books are 1,563 works. The rule is in [DECISIONS](DECISIONS.md)
- [x] "From your shelf" on the home page
- [x] Buy a copy: links to Amazon India, Flipkart and Google Play Books, without affiliate codes
- [x] The new tables and functions are in the live database since 30 December: 378 MB. No book was changed
- [x] Searches stay fast while Vercel builds a preview. Before, they took up to 26 seconds then, with the old search and the new one. During the build of 30 December at 18:15 UTC, 73 searches on the live site took 0.4 seconds in the middle and 3.1 at most. A search that takes longer than a second says so
- [x] The 44 adult books are no longer hidden. They have a genre of their own, "Adult". After a rehearsal on a copy, exactly these 44 books changed in the live database on 30 December 2026. What an undo needs is kept with run 52839678193 until 30 March 2027
- [ ] The Google Books key works on the live site. The first test found no price for 20 books, because Google's filter for paid e-books finds nothing for India. The search without it is in pull request 10
- [ ] Speed measured again
- [x] Pictures in three lights, in [docs/design](design/), named `part-3-…`. They show a test copy of the library
- [x] The owner said "merge" on 31 December 2026

## Stage 4, part 2: the pages

First the three most important pages, so they can be reviewed early:

- [x] Home page, with search suggestions, the shelf, the walk through time and the genre spines
- [x] Browse at `/browse`, with covers or a shelf, all filters and their numbers. `/catalogue` leads there
- [x] Book page with a cover that opens. The writers of the same time and similar books are simple for now
- [x] The headline is easy to read over every cover: at least 10:1 in the three lights and at five widths
- [x] More drawings for the 10 biggest genres. A test checks the 60 most read books of each: the same look at most 3 times
- [x] Own drawings for the 24 books on the wall of the home page, in all their editions
- [x] Playwright and axe test the pages in a real browser, against a real database with invented books
- [x] The preview checked with the live database

Then:

- [x] Adult books (44), books that leave (40) and wrong languages (603): two rehearsals with the same result, then the live change on 30 December 2026. What an undo needs is kept with run 52713496149 until 30 March 2027
- [x] Writers with uncertain years are on the line of years with "about". A small table answers it fast. Plato comes with the first Gutenberg run after the merge, because his year of death was left out before
- [x] Genre, language, author and time pages
- [x] Space in the database (about 370 MB of the 390 we allow), wrong main genres, caching and robots, search times
- [x] Pictures of every page in the three lights, on desktop and phone, in [design](design/)
- [x] Lighthouse on the live site on 30 December 2026: home 78 to 96, Browse 97, book 87 to 92, and 100 for accessibility
- [x] Report to the owner

## Faster pages

Measured on the live site on 30 December 2026.

|                                                                       | Before          | After                                                          | Goal     |
| --------------------------------------------------------------------- | --------------- | -------------------------------------------------------------- | -------- |
| First visit to 20 random books: the book shows in under 1.5 s         | 4 and 2 of 20   | 19 and 19 of 20                                                | 18 of 20 |
| The rows below it show in under 3 s                                   | 16 and 17 of 20 | 20 of 20; in an earlier, incomplete run two took 3.7 and 4.0 s | all      |
| Home page, HTML                                                       | 653 KB          | 379 KB                                                         |          |
| Home page, script data in it                                          | 380 KB          | 200 KB                                                         |          |
| Home page, Lighthouse on a phone, middle of 5 runs on a GitHub runner | not measured    | 97, 95 and 99                                                  | 90       |
| The same on the owner's computer while it was busy                    | 71              | 71                                                             | 90       |

Lighthouse depends on the computer it runs on. The computer of the owner gave the old page 94 when it was free and 71 when it was busy, so the runner is the fairer place.

## Stage 4, part 1: foundation and drawn covers

The approved design is [quiet-place-design.html](design/quiet-place-design.html). It has sample books. The site shows only our own.

- [x] Plan changed, design saved, draft pull request open
- [x] Colours, type sizes, spacing and motion as tokens, fonts through `next/font`
- [x] Three kinds of light, chosen before the first paint
- [x] `/status` page
- [x] Drawn covers for 37 genres
- [x] Preview pages with real covers. Only `/covers/poetry` and so on are left, with 60 covers of one genre. They go away before the new design is live
- [x] All 229,748 titles measured in Chrome with the real fonts. No line leaves its cover. 4,910 very long titles (2.1%) end with "…"
- [x] The page with 60 covers scrolls without a late frame on a simulated phone, 4 times slower than this PC
- [x] axe finds no WCAG 2.2 AA violation in the three lights, on phone and desktop
- [x] [Screenshots](design/) in the three lights
- [x] Report to the owner. Part 1 is approved

## The live catalogue, 30 December 2026

- 229,708 books: 78,543 from Project Gutenberg and 151,165 from Open Library, as links to scans at the Internet Archive
- 55,455 may be hosted later, 174,293 are link-only, 0 can be read here yet
- 82,522 books have a summary: 77,177 from Project Gutenberg and 5,345 from Open Library
- The whole database takes about 380 MB of the free 500 MB. It was 249.6 MB before Stage 2B
- The weekly Gutenberg update runs on Mondays. GitHub started the first one on 28 December at 13:31 UTC, 9 hours after its planned time, and it passed. After the merge of Stage 2B it was started once by hand, and it works with the new tables

## Wrong scans and books that came out later

The live catalogue is repaired since 30 December 2026. [All 724 books](reviews/wrong-scans.md) are listed for a look.

- [x] All 151,750 books from Open Library compared with the title and creator of their scan at the Internet Archive
- [x] That title can be wrong too, so the id of the scan is a second witness. Where the two name different books, the first pages were read. Of the 578 books on the first list, 24 stay with their scan
- [x] 136,295 other books compared in the same way. 173 scans were read, and 109 of them show another book. 14,816 ids are only numbers and can't be compared
- [x] Now 663 books open another book: 146 have another scan that fits, 517 have none. Every new scan was checked by its first pages
- [x] 61 books came out after 1930, such as "Summerhill". Each has its real year and how we know it
- [x] Both rules are in the pipeline with tests, so the next load does the same
- [x] Rehearsal on a copy of the live database: only these 724 books change, and a second run finds nothing left to do
- [x] The health check waits about 4 minutes. In its first real run the AI service answered 502 six times and was awake after 104 seconds
- [x] The owner says yes to the change in the live database and to the merge
- [x] Live change: 146 books have another scan and 578 left the site. A second run found nothing left to do
- [x] Check of the site: the totals fit and 20 random removed books are gone

Known limits:

- 14,816 ids are only numbers. There only the Archive's title was compared, and it can be wrong
- 145 of the books that left have an id that can't be compared, so a few of them may have had the right scan
- If the id and the title of a scan name the same wrong book, or share a word with ours by chance, nobody notices
- Wrong years were found by rules and by reading. The list of 61 books may not be complete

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

## For Stage 3

- The weekly load writes `host_status` for every book, so it must learn to leave `readable` books alone.
