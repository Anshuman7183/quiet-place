Builds the catalogue from two sources. It runs in GitHub Actions, in the workflow "Catalogue".

| File                    | What it does                                                  |
| ----------------------- | ------------------------------------------------------------- |
| `download.py`           | Gutenberg: fetches the two catalogue files, once a week       |
| `gutenberg.py`          | Gutenberg: reads them                                         |
| `rights.py`             | Gutenberg: decides whether we may host a book                 |
| `open_library.py`       | Open Library: takes what we need from the dump                |
| `open_scans.py`         | Internet Archive: lists the scans that anyone can open        |
| `open_library_books.py` | Open Library: leaves out bad records and chooses the best     |
| `open_links.py`         | Internet Archive: opens 300 random links as a visitor         |
| `clean.py`              | Tidies names, titles and years, and finds downloads by robots |
| `genres.py`             | Sorts books into genres                                       |
| `famous_books.txt`      | The Famous Books collection                                   |
| `catalogue.py`          | Puts the parts together into rows                             |
| `load.py`               | Writes the rows to the database                               |
| `report.py`             | Prints counts and samples                                     |

## Gutenberg

Updates itself every Monday.

## Open Library

Refresh it by hand, at most a few times a year. In the Actions tab, open "Catalogue", choose "Run workflow", and run these in order:

1. Source `open-library-dump`: about 5 minutes.
2. Source `open-library-scans`: about 45 minutes, because it asks the Archive slowly.
3. Source `open-library`, target `rehearsal`: loads everything into a throwaway database, measures it, and checks 300 links.
4. Source `open-library`, target `live`.

GitHub keeps the files of steps 1 and 2 for 7 days.
