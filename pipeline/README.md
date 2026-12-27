Builds the catalogue from Project Gutenberg's own files. It runs in GitHub Actions.

| File           | What it does                                         |
| -------------- | ---------------------------------------------------- |
| `download.py`  | Fetches the two catalogue files, at most once a week |
| `gutenberg.py` | Reads them                                           |
| `clean.py`     | Tidies names, titles and years                       |
| `genres.py`    | Sorts books into genres                              |
| `rights.py`    | Decides whether we may host a book                   |
| `catalogue.py` | Puts those together into rows                        |
| `load.py`      | Writes the rows to the database                      |
| `report.py`    | Prints counts and samples                            |
