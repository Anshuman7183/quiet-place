"""Reads Open Library's monthly dump and keeps the old books that have a scan.

The dump is read as Parquet files from Hugging Face, so only the columns we need
are downloaded: https://huggingface.co/datasets/open-index/open-library
"""

from pathlib import Path

import duckdb

# This exact version of the files: the dump of February 2026.
DUMP = "2026-02"
REVISION = "099e7bd96f132dc57d4c94a7d7ba416868e7d4d9"
FILES = f"hf://datasets/open-index/open-library@{REVISION}/data"

FIRST_YEAR = 1400
YEARS_IN_COPYRIGHT = 96  # a book of 1930 became free in the USA on 1 January 2026


def last_free_year(current_year: int) -> int:
    return current_year - YEARS_IN_COPYRIGHT


def extract(folder: Path, last_year: int, source: str = FILES) -> None:
    """Save the editions with a scan and an old print year, with their works and authors."""
    folder.mkdir(parents=True, exist_ok=True)
    db = duckdb.connect()
    db.execute("set preserve_insertion_order = false")

    def save(name: str, query: str) -> None:
        target = folder / f"{name}.parquet"
        db.execute(f"copy ({query}) to '{target.as_posix()}' (format parquet, compression zstd)")
        db.execute(f"create view {name} as from '{target.as_posix()}'")
        row = db.execute(f"select count(*) from {name}").fetchone()  # noqa: S608
        print(f"{name}: {row[0] if row else 0}", flush=True)

    save(
        "editions",
        f"""
        select key, title, subtitle, work_keys->>'$[0]' as work_key, author_keys, ocaid,
          publish_date, regexp_extract(publish_date, '\\d{{4}}')::int as year,
          languages, subjects, genres, series, publishers, by_statement, contributions,
          description, lc_classifications, dewey_decimal_class, number_of_pages,
          length(concat(isbn_10, isbn_13)) > 4 as has_isbn
        from '{source}/editions/*.parquet'
        where ocaid is not null
          and try_cast(regexp_extract(publish_date, '\\d{{4}}') as int)
            between {FIRST_YEAR} and {last_year}
        """,  # noqa: S608
    )
    save(
        "works",
        f"""
        select key, title, subtitle, author_keys, description, subjects, subject_people,
          subject_places, subject_times, lc_classifications, first_publish_date
        from '{source}/works/*.parquet'
        where key in (select work_key from editions)
        """,  # noqa: S608
    )
    save(
        "authors",
        f"""
        with wanted as (
          select unnest(from_json(author_keys, '["varchar"]')) as key from works
          union
          select unnest(from_json(author_keys, '["varchar"]')) from editions
        )
        select key, name, personal_name, birth_date, death_date, entity_type
        from '{source}/authors/*.parquet'
        where key in (select key from wanted)
        """,  # noqa: S608
    )
    # How often each work was printed, and how many readers saved it.
    save(
        "edition_counts",
        f"""
        select work_keys->>'$[0]' as work_key, count(*) as editions
        from '{source}/editions/*.parquet'
        where work_keys->>'$[0]' in (select key from works)
        group by 1
        """,  # noqa: S608
    )
    save(
        "reader_counts",
        f"""
        select work_key, count(*) as readers
        from '{source}/reading-log/*.parquet'
        where work_key in (select key from works)
        group by 1
        """,  # noqa: S608
    )
