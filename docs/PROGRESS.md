# Progress

**The website is finished and live** at https://quiet-place-eight.vercel.app since 31 December 2026. Reading on the site works. The next pieces are in [PLAN](PLAN.md). After a long break, start with [AFTER-A-BREAK](AFTER-A-BREAK.md).

## Finished

| What                                                                                 | Pull request                                                                                                                                                              |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation, and the catalogue of Project Gutenberg with a weekly update              | [1](https://github.com/Anshuman7183/quiet-place/pull/1), [2](https://github.com/Anshuman7183/quiet-place/pull/2)                                                          |
| 151,000 scans from Open Library, 37 genres, Famous Books, filters with counts        | [3](https://github.com/Anshuman7183/quiet-place/pull/3)                                                                                                                   |
| Wrong summaries taken out                                                            | [4](https://github.com/Anshuman7183/quiet-place/pull/4)                                                                                                                   |
| Wrong scans repaired, books that came out later taken out                            | [5](https://github.com/Anshuman7183/quiet-place/pull/5)                                                                                                                   |
| The design: home, Browse, book, genre, language, writer and time pages, drawn covers | [6](https://github.com/Anshuman7183/quiet-place/pull/6), [7](https://github.com/Anshuman7183/quiet-place/pull/7), [8](https://github.com/Anshuman7183/quiet-place/pull/8) |
| My shelf, Surprise me, editions, shop links, the genre "Adult"                       | [9](https://github.com/Anshuman7183/quiet-place/pull/9)                                                                                                                   |
| Reading on the site: our own reader and the reader of the Internet Archive           | [10](https://github.com/Anshuman7183/quiet-place/pull/10)                                                                                                                 |
| Every page checked, README, daily checks on Vercel, this file                        | [11](https://github.com/Anshuman7183/quiet-place/pull/11)                                                                                                                 |

## Search by meaning, [pull request 13](https://github.com/Anshuman7183/quiet-place/pull/13)

**Paused by the owner on 31 December 2026.** Built and tested, not live. Finished: the service part (`services/api/app/meaning.py`), the file with the numbers (`make_vectors.py`, `books.sql`, the workflow "Meaning"), the part on the search page (`books-that-fit.tsx`, `lib/meaning.ts`), and tests for all of them. The database did not change and needs no migration. The preview can't show the new part, because Render runs `main`.

To go on:

1. Merge `main` into this branch. Pull request 12 changes `services/api/app/main.py` and `settings.py` too, so keep both sides
2. Let all checks run again. Render's 512 MB must be enough for both parts together. This part alone took 305 MB in the test
3. The owner decides about the release `book-vectors`, and says "merge"

After the merge:

1. Run the workflow "Meaning" on `main` once. It makes the release `book-vectors`, and without that file the part stays hidden
2. Wait until Render has the new version, and search the live site for "a boy finds a map and sails away with pirates"
3. Write into this file that it is live

40 descriptions of known books, without a word of the title. "In the first 10" is the number that counts. The first four rows compare books with a summary only:

| Way                                      | In the first 10 | Memory for a question |
| ---------------------------------------- | --------------- | --------------------- |
| potion-base-8M, chosen                   | 25              | 218 MB                |
| multilingual-e5-small                    | 22              | 628 MB, too much      |
| all-MiniLM-L6-v2                         | 20              | 259 MB                |
| potion-multilingual-128M                 | 13              | 2,466 MB, too much    |
| The chosen one with all books            | 20              |                       |
| The chosen one with short binary numbers | 15              |                       |
| The normal search                        | 0               |                       |

The memory was measured with the numbers of all 229,708 books, so the real service needs less. Room in the database, had we used it: 9.5 MB for the books with a summary, 22 to 25 MB for all.

## Checked on the live site on 31 December 2026

- 9 of 9 books that pass the copyright rule opened, the first words after 1.6 to 4.1 seconds. The second time all came from Vercel's cache, after about 1 second. Books that don't pass have only their link, and the server refuses their text too
- 5 of 5 scans opened. Nothing is loaded from archive.org before a press on "Read"
- 13 of 20 books had a price in India. Before the fix of the same day it was 0
- 18 kinds of pages in three lights, on desktop and phone: no page is wider than the screen, and axe finds nothing against WCAG 2.2 AA. 188 links inside the site: all work
- Lighthouse on a phone, middle of 5 runs: home 97, Browse 91, a book 99, and 100 for accessibility

For about a minute that afternoon the free database did not answer, and Browse, search and new genre pages showed an error. The reason is not known, and it did not come back with 8 visitors at once. Since then a question that fails at once is asked a second time.

## The catalogue, 30 December 2026

- 229,708 books: 78,543 from Project Gutenberg and 151,165 scans
- 55,455 can be opened in our own reader. The number is from the catalogue; not every one was opened
- 82,522 have a summary: 77,177 from Project Gutenberg and 5,345 from Open Library
- The database takes about 380 MB of the free 500 MB

## Jobs that run by themselves

| Job               | Where          | When                                         | If it stops                                       |
| ----------------- | -------------- | -------------------------------------------- | ------------------------------------------------- |
| Catalogue         | GitHub Actions | Mondays                                      | No new books and old reader numbers. Nothing else |
| Meaning           | GitHub Actions | On the 2nd of each month                     | New books are missing in the search by meaning    |
| Health check      | GitHub Actions | Four times a day                             | Nobody is warned                                  |
| Daily checks      | Vercel         | Four times a day, within 1, 7, 13 and 19 UTC | Supabase may pause after a quiet week             |
| Keep search awake | The database   | Every minute                                 | The first search after a quiet time is slow       |

GitHub stops its three after 60 days without a change in the repo. The first weekly run that knows the genre "Adult" is on 4 January 2027.

## Known limits

- 14,816 scans have only a number as id, so they could be compared by title only
- A wrong scan that shares a word with our book by chance is not noticed
- The list of books that came out later may not be complete
- What an undo of the change of 30 December needs is kept at GitHub until 30 March 2027

What was measured in each stage stands in its pull request. The lists that people read are in [reviews](reviews/), and pictures of the stages in [design](design/).
