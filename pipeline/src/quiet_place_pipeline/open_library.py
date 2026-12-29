"""Reads Open Library's monthly dump and keeps the old books that have a scan.

The dump is read as Parquet files from Hugging Face:
https://huggingface.co/datasets/open-index/open-library
Each file is downloaded whole with one request, filtered and deleted, so the
13 GB never have to be on the disk together.
"""

import time
import urllib.error
import urllib.request
from collections.abc import Callable
from pathlib import Path

import duckdb

# This exact version of the files: the dump of February 2026.
DUMP = "2026-02"
REVISION = "099e7bd96f132dc57d4c94a7d7ba416868e7d4d9"
ADDRESS = f"https://huggingface.co/datasets/open-index/open-library/resolve/{REVISION}/data"
FILES = {"editions": 56, "works": 41, "authors": 16, "reading-log": 12}
CLIENT = "library-catalogue/1.0"

FIRST_YEAR = 1400
YEARS_IN_COPYRIGHT = 96  # a book of 1930 became free in the USA on 1 January 2026

# A year is the first four digits in a row: "c1894", "April 1, 1894", "[1894?]".
YEAR = r"try_cast(regexp_extract(publish_date, '\d{4}') as int)"

QUERIES = {
    # Editions with a scan and an old print year.
    "editions": f"""
        select key, title, subtitle, work_keys->>'$[0]' as work_key, author_keys, ocaid,
          publish_date, {YEAR} as year, languages, subjects, genres, series, publishers,
          by_statement, contributions, description, lc_classifications, dewey_decimal_class,
          number_of_pages, length(concat(isbn_10, isbn_13)) > 4 as has_isbn
        from file
        where ocaid is not null and {YEAR} between {FIRST_YEAR} and $last_year
    """,  # noqa: S608
    # How often each work was printed.
    "edition_counts": """
        select work_keys->>'$[0]' as work_key, count(*) as editions
        from file where work_keys is not null group by 1
    """,
    "works": """
        select key, title, subtitle, author_keys, description, subjects, subject_people,
          subject_places, subject_times, lc_classifications, first_publish_date
        from file where key in (select work_key from editions)
    """,
    "authors": """
        select key, name, personal_name, birth_date, death_date, entity_type
        from file where key in (
          select unnest(from_json(author_keys, '["varchar"]')) from works
          union
          select unnest(from_json(author_keys, '["varchar"]')) from editions
        )
    """,
    # How many readers saved a work.
    "reader_counts": """
        select work_key, count(*) as readers
        from file where work_key in (select key from works) group by 1
    """,
}


def last_free_year(current_year: int) -> int:
    return current_year - YEARS_IN_COPYRIGHT


def download(address: str, target: Path) -> None:
    request = urllib.request.Request(address, headers={"User-Agent": CLIENT})  # noqa: S310
    for attempt in range(1, 7):
        try:
            with urllib.request.urlopen(request, timeout=120) as reply, target.open("wb") as file:  # noqa: S310
                while chunk := reply.read(1 << 20):
                    file.write(chunk)
            return
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt == 6:
                raise
            time.sleep(10 * 2**attempt)  # also when we are told that we ask too often


def extract(
    folder: Path, last_year: int, fetch: Callable[[str, Path], None] = download
) -> dict[str, int]:
    """Save the small part of the dump that we need. Returns the number of rows."""
    folder.mkdir(parents=True, exist_ok=True)
    db = duckdb.connect()
    temporary = folder / "file.parquet"
    rows: dict[str, int] = {}

    def read(kind: str, *names: str) -> None:
        for number in range(FILES[kind]):
            fetch(f"{ADDRESS}/{kind}/{kind}-{number:05}.parquet", temporary)
            db.execute(f"create or replace view file as from '{temporary.as_posix()}'")
            for name in names:
                start = f"create table {name} as" if number == 0 else f"insert into {name}"
                query = QUERIES[name]
                db.execute(
                    f"{start} {query}", {"last_year": last_year} if "$last_year" in query else None
                )
            temporary.unlink()
        for name in names:
            row = db.execute(f"select count(*) from {name}").fetchone()  # noqa: S608
            rows[name] = row[0] if row else 0
            print(f"{name}: {rows[name]}", flush=True)

    read("editions", "editions", "edition_counts")
    read("works", "works")
    read("authors", "authors")
    read("reading-log", "reader_counts")

    # A work can be in several files, so its counts have to be added up.
    for name, column in (("edition_counts", "editions"), ("reader_counts", "readers")):
        db.execute(
            f"create or replace table {name} as"  # noqa: S608
            f" select work_key, sum({column})::int as {column} from {name}"
            " where work_key in (select key from works) group by 1"
        )
    for name in QUERIES:
        target = (folder / f"{name}.parquet").as_posix()
        db.execute(f"copy {name} to '{target}' (format parquet, compression zstd)")
    return rows
