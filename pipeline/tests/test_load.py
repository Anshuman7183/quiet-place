"""These run against a real, empty Postgres in CI. See the "database" job."""

import os
from collections.abc import Iterator
from dataclasses import replace
from typing import Any

import psycopg
import pytest

from quiet_place_pipeline import report
from quiet_place_pipeline.catalogue import Catalogue, build
from quiet_place_pipeline.gutenberg import RawBook, RawPerson
from quiet_place_pipeline.load import CatalogueShrankError, save

URL = os.environ.get("TEST_DB_URL", "")
pytestmark = pytest.mark.skipif(not URL, reason="needs TEST_DB_URL")


def catalogue(size: int = 40) -> Catalogue:
    records = [
        RawBook(
            id=number,
            type="Text",
            title=f"Book {number}",
            release_date="2001-01-01",
            rights="Public domain in the USA.",
            downloads=number,
            languages=["en"],
            people=[RawPerson(number, f"Writer, W{number}", "creator", 1800, 1850)],
            subjects=["English poetry"],
            summary="Tab\tand \\ and\nnew line. (This is an automatically generated summary.)",
        )
        for number in range(1, size + 1)
    ]
    rows = [{"Text#": str(r.id), "Authors": f"{r.people[0].name}, 1800-1850"} for r in records]
    return build(records, rows, 2026)


def load(new: Catalogue) -> None:
    save(URL, new, report.count(new))


def ask(query: Any) -> list[tuple[Any, ...]]:
    with psycopg.connect(URL) as db:
        return db.execute(query).fetchall()


@pytest.fixture(autouse=True)
def empty_database() -> Iterator[None]:
    with psycopg.connect(URL) as db:
        for table in ("books", "people", "genres"):
            db.execute(f"delete from public.{table}")  # type: ignore[arg-type]  # noqa: S608
    yield


def test_loads_every_part_of_a_book() -> None:
    load(catalogue())
    assert ask("select count(*) from books") == [(40,)]
    assert ask(
        "select title, primary_genre, host_status, popularity, summary, summary_source"
        " from books join book_popularity on book_id = id where id = 7"
    ) == [("Book 7", "poetry", "eligible", 7, "Tab\tand \\ and\nnew line.", "gutenberg_automatic")]
    assert ask("select name, original_name from people where id = 7") == [
        ("W7 Writer", "Writer, W7")
    ]
    assert ask("select counts->>'books' from catalogue_stats") == [("40",)]


def test_running_again_changes_nothing() -> None:
    load(catalogue())
    before = ask("select id, xmin::text from books order by id")
    load(catalogue())
    assert ask("select id, xmin::text from books order by id") == before
    assert ask("select count(*) from book_people") == [(40,)]
    assert ask("select count(*) from book_genres") == [(40,)]


def test_updates_changed_books_and_removes_missing_ones() -> None:
    first = catalogue()
    load(first)
    changed = replace(
        first.books[0], title="New title", search_text="new title", genres=("drama",)
    )
    load(Catalogue([changed, *first.books[1:-1]], first.people[:-1]))
    assert ask("select title, primary_genre from books where id = 1") == [("New title", "drama")]
    assert ask("select genre_id from book_genres where book_id = 1") == [("drama",)]
    # A trigger keeps the search table in step.
    assert ask("select count(*) from book_search") == [(39,)]
    assert ask("select search_text from book_search where book_id = 1") == [("new title",)]
    assert ask("select count(*) from books") == [(39,)]
    assert ask("select count(*) from people") == [(39,)]


def test_stops_when_the_new_file_is_much_smaller() -> None:
    load(catalogue(40))
    with pytest.raises(CatalogueShrankError):
        load(catalogue(38))  # exactly 5% fewer
    assert ask("select count(*) from books") == [(40,)]
    assert ask("select status from pipeline_runs order by id desc limit 1") == [("failed",)]
    load(catalogue(39))  # 2.5% fewer is fine
    assert ask("select count(*) from books") == [(39,)]


def test_a_failed_load_leaves_the_old_catalogue() -> None:
    first = catalogue()
    load(first)
    broken = replace(first.books[0], title="Changed", host_status="nonsense")
    with pytest.raises(psycopg.errors.CheckViolation):
        load(Catalogue([broken, *first.books[1:]], first.people))
    assert ask("select title from books where id = 1") == [("Book 1",)]
    assert ask("select status, counts->>'error' from pipeline_runs order by id desc limit 1") == [
        ("failed", "CheckViolation")
    ]
