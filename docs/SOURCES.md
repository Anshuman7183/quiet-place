# Sources

## Project Gutenberg catalogue

Rules read on 27 December 2026 from [offline catalogs](https://www.gutenberg.org/ebooks/offline_catalogs) and [robot access](https://www.gutenberg.org/policy/robot_access.html).

**What the pages say**

- "The Project Gutenberg website is intended for human users only." Automated tools can get the IP address blocked for a while or for good.
- The whole catalogue is offered as ready-made files for exactly this purpose, and "the catalog data are granted to the public domain."
- `pg_catalog.csv` is updated once a week. The large RDF/XML file is updated daily and is all the per-book records joined together.
- Book files are a separate matter: a private mirror, or the harvest address with a 2-second wait. This stage downloads no book files.
- The pages don't say whether they block cloud servers such as GitHub's, and they give no number for how often a file may be downloaded.

**What we do**

- Download two files only, from `https://www.gutenberg.org/cache/epub/feeds/`: `pg_catalog.csv` and the RDF/XML archive. No book pages are opened.
- Keep both in the GitHub Actions cache, and don't download again until the saved copy is 7 days old.
- Never commit the files.
- If a download is refused, the job stops. It does not retry from another address.
- GitHub keeps a cache for each branch or pull request apart, so the first run on `main` after a merge downloads the files once more.

**What the files contain** (looked at on 27 December 2026)

| Field                                    | CSV | RDF | What we do with it                                             |
| ---------------------------------------- | --- | --- | -------------------------------------------------------------- |
| Number, type, title, release date        | yes | yes | Keep type Text. Skip records with no title                     |
| Language                                 | yes | yes | Store the first one. 218 books list more than one              |
| People: name, role, birth and death year | yes | yes | See below                                                      |
| Subjects, library class, bookshelves     | yes | yes | Genres and search                                              |
| Person number                            | no  | yes | The id in `people`                                             |
| Rights                                   | no  | yes | Copyright decision                                             |
| Downloads in the last 30 days            | no  | yes | `book_filters`                                                 |
| Reading ease score                       | no  | yes | `reading_ease`. Missing for about 5%                           |
| Summary                                  | no  | yes | Missing for about 2%. 98% are marked "automatically generated" |
| Word count                               | no  | no  | Left empty                                                     |

**The two files disagree about uncertain years.** The CSV writes "1931?", but the RDF file writes a plain number for the same person. For 77 people that would make a guess look like a fact, so a death year counts as known only if both files give the same year without a question mark.

## The texts of Project Gutenberg

Read on 31 December 2026: [robot access](https://www.gutenberg.org/policy/robot_access.html), [terms of use](https://www.gutenberg.org/policy/terms_of_use.html), [licence](https://www.gutenberg.org/policy/license.html) and the [list of mirrors](https://dev.gutenberg.org/dirs/MIRRORS.ALL).

**What the pages say**

- The website is "intended for human users only". For many books: "download them from one of our mirrors, not from the main site."
- `gutenberg.pglaf.org` is on the list as "High-speed mirror. Includes cache/generated files". It is run by Project Gutenberg and has no robots.txt.
- "If you strip the Project Gutenberg license and all references to Project Gutenberg from the text, you are left with a text unrestricted by U.S. intellectual property law."
- No page says anything about a site that fetches single books from a mirror for its readers. It is not forbidden, and it is not named as allowed either.

**What we do**

- One file per press, only from that mirror, and then a month from the cache.
- `/book/*/read` and `/api/` are closed for robots, and the server refuses them too.

## Open Library

Read on 28 December 2026: [data dumps](https://openlibrary.org/developers/dumps), [licensing](https://openlibrary.org/developers/licensing), and the [same data as Parquet files](https://huggingface.co/datasets/open-index/open-library).

**What the pages say**

- The dumps are made once a month, for people who want all the data. The website's API is not meant for that.
- "The Internet Archive does not assert any new copyright or other proprietary rights over any of the material in the Open Library database." It adds that there may be existing rights in some contributions.
- The Parquet copy is marked CC0 1.0. It is made by other people from the official dump of February 2026.

**What we do**

- Read the Parquet copy (version `099e7bd9`), only the columns we need. Nothing is asked from openlibrary.org.
- Do this by hand, at most a few times a year.
- Show "Description by the volunteers of Open Library" under each description, and never write one ourselves.
- Leave out descriptions that belong to another book. In a sample of 200, 6 did. See "A summary must name its book" in [DECISIONS.md](DECISIONS.md).

**What the data contains:** 1,712,166 editions with a scan and a print year from 1400 to 1930, belonging to 1,431,743 works. Many years are false. "18--" was stored as 1800: where the author's birth year is known, half of the books "of 1800" are by people born later.

## Internet Archive

Read on 28 December 2026: [search help](https://archive.org/help/aboutsearch.htm), [metadata API](https://archive.org/developers/md-read.html), and the page for [bots](https://archive.org/developers/bots.html).

**What we do**

- Ask the documented scraping API for the list of scans that are open: a text, linked to Open Library, dated up to the last allowed year, and without the mark `access-restricted-item`, which means "only for borrowing". On 28 December 2026 that gave 1,684,869 scans.
- One request at a time, 10,000 scans for each, with a pause, a generic client name, and a longer pause when asked.
- Before a load, check 300 random scans the way a visitor who is not logged in would open them. If fewer than 98% open, the job fails.
- Read the title and creator of each scan with the same request, only to compare them with our book. They are not shown or stored in the database.
- Copy no scan, page or cover. A book page links to `https://archive.org/details/...`.

## Comics

Read on 28 and 29 December 2026.

| Source                                                 | What we found                                                                                                                                           | What we do                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [Pepper&Carrot](https://www.peppercarrot.com)          | CC BY 4.0, by David Revoy. 39 episodes in an official list. The site asks not to use AI on the pictures                                                 | Nothing yet. The owner decides                      |
| [StoryWeaver](https://storyweaver.org.in)              | Picture books in 259 languages and dialects. Its official feed for library apps lists 17,892 titles, 17,876 under CC BY 4.0 and 16 in the public domain | Nothing yet. The owner decides                      |
| [Digital Comic Museum](https://digitalcomicmuseum.com) | No written permission for collecting, and it refuses automated visits                                                                                   | A link on the page "More free comics", nothing else |
| [Comic Book Plus](https://comicbookplus.com)           | No written permission for collecting, and it refuses automated visits                                                                                   | A link on the page "More free comics", nothing else |

Marvel, DC, manga and other comics that are still under copyright are never added.
