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
| Downloads in the last 30 days            | no  | yes | `book_popularity`                                              |
| Reading ease score                       | no  | yes | `reading_ease`. Missing for about 5%                           |
| Summary                                  | no  | yes | Missing for about 2%. 98% are marked "automatically generated" |
| Word count                               | no  | no  | Left empty until Stage 3                                       |

**The two files disagree about uncertain years.** The CSV writes "1931?", but the RDF file writes a plain number for the same person. For 77 people that would make a guess look like a fact, so a death year counts as known only if both files give the same year without a question mark.
