"""These run against a real, empty Postgres in CI. See the "database" job."""

import os
from collections.abc import Iterator
from dataclasses import replace
from typing import Any

import psycopg
import pytest

from quiet_place_pipeline import load as loader
from quiet_place_pipeline import report
from quiet_place_pipeline.catalogue import (
    FIRST_OPEN_LIBRARY_ID,
    Book,
    Catalogue,
    Credit,
    Person,
    build,
)
from quiet_place_pipeline.corrections import Language
from quiet_place_pipeline.genres import BY_ID
from quiet_place_pipeline.gutenberg import RawBook, RawPerson
from quiet_place_pipeline.load import (
    CatalogueShrankError,
    Change,
    DatabaseTooBigError,
    correct,
    gutenberg_titles,
    remove_summaries,
    repair,
    save,
    scan_ids,
    scans_we_open,
    sort_again,
    tidy,
)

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


def scans(size: int = 40) -> Catalogue:
    """Books from Open Library, with invented details."""
    first = FIRST_OPEN_LIBRARY_ID
    return Catalogue(
        [
            Book(
                id=first + number,
                title=f"Old book {number}",
                language="fr",
                popularity=5,
                genres=(BY_ID["poetry"], BY_ID["rare-and-early-books"]),
                credits=(Credit(first + number, "author", 1700, None),),
                writers=f"Poète {number}",
                subjects=("French poetry", "Roses"),
                writer_year=1740,
                author_key=f"Poète {number}",
                scan_id=f"scan{number}",
                print_year=1750,
            )
            for number in range(1, size + 1)
        ],
        [Person(first + n, f"Poète {n}", None, 1700, None) for n in range(1, size + 1)],
        first_id=first,
    )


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
        "select title, primary_genre, host_status, summary, summary_source, subjects, source"
        " from books where id = 7"
    ) == [
        (
            *("Book 7", "poetry", "eligible", "Tab\tand \\ and\nnew line.", "gutenberg_automatic"),
            *(None, "gutenberg"),
        )
    ]
    assert ask(
        "select genres, popularity, writer_year, has_summary, title_key, author_key"
        " from book_filters where book_id = 7"
    ) == [(1 << 3, 7, 1840, True, "book 7", "writer, w7")]
    assert ask("select name, original_name from people where id = 7") == [
        ("W7 Writer", "Writer, W7")
    ]
    assert ask("select counts->>'books' from catalogue_stats") == [("40",)]


def test_running_again_changes_nothing() -> None:
    load(catalogue())
    tables = ("books", "book_filters", "book_search", "people", "book_people")
    before = [ask(f"select xmin::text, * from {table} order by 2") for table in tables]  # noqa: S608
    load(catalogue())
    assert [ask(f"select xmin::text, * from {table} order by 2") for table in tables] == before  # noqa: S608
    assert ask("select count(*) from book_people") == [(40,)]


def test_updates_changed_books_and_removes_missing_ones() -> None:
    first = catalogue()
    load(first)
    changed = replace(first.books[0], title="New title", genres=(BY_ID["drama"],))
    load(Catalogue([changed, *first.books[1:-1]], first.people[:-1]))
    assert ask("select title, primary_genre from books where id = 1") == [("New title", "drama")]
    assert ask("select genres from book_filters where book_id = 1") == [(1 << 2,)]
    assert ask("select count(*) from book_search") == [(39,)]
    assert ask("select book_id from book_search where search_words @@ 'titl & theatr'") == [(1,)]
    assert ask("select count(*) from books") == [(39,)]
    assert ask("select count(*) from people") == [(39,)]


def test_the_two_sources_never_touch_each_other() -> None:
    load(catalogue())
    load(scans())
    everything = "select id, source, source_id, xmin::text from books order by id"
    both = ask(everything)
    assert both[6][:3] == (7, "gutenberg", "7")
    assert both[-1][:3] == (1_000_000_040, "open_library", "OL40W")
    assert ask("select counts -> 'places' from catalogue_stats") == [
        ({"gutenberg": 40, "archive": 40},)
    ]

    # The weekly job with one book fewer removes that book and nothing else.
    load(catalogue(39))
    assert ask(everything) == [row for row in both if row[0] != 40]
    assert ask("select count(*) from people") == [(79,)]
    load(scans(39))
    assert ask(everything) == [row for row in both if row[0] not in (40, 1_000_000_040)]

    with pytest.raises(ValueError, match="other source"):
        load(replace(scans(), first_id=0))
    assert ask("select count(*) from books") == [(78,)]


def test_a_book_from_open_library_shows_its_subjects() -> None:
    load(scans())
    assert ask("select subjects, scan_id, print_year from books where source_id = 'OL7W'") == [
        ("French poetry; Roses", "scan7", 1750)
    ]
    assert ask("select search_catalogue('poete roses') ->> 'total'") == [("40",)]


def test_takes_summaries_away_and_changes_nothing_else() -> None:
    first = FIRST_OPEN_LIBRARY_ID
    old = scans(4)
    old.books[:3] = [
        replace(b, summary=f"About book {b.id}", summary_source="open_library")
        for b in old.books[:3]
    ]
    load(catalogue(3))
    load(old)
    before = {t: ask(f"select xmin::text, * from {t} order by 2") for t in ("books", "people")}  # noqa: S608
    count = "select search_catalogue(with_summary => true) ->> 'total'"
    assert ask(count) == [("6",)]

    # Book 4 has no summary, 99 isn't listed, and 1 is a number of Gutenberg.
    wrong = [(first + 2, "Roses"), (first + 3, None), (first + 4, "x"), (first + 99, "x"), (1, "x")]
    assert remove_summaries(URL, wrong) == 2

    assert ask(
        "select id, summary, summary_source, subjects from books where id > 1000000000 order by id"
    ) == [
        (first + 1, f"About book {first + 1}", "open_library", None),
        (first + 2, None, None, "Roses"),
        (first + 3, None, None, None),
        (first + 4, None, None, "French poetry; Roses"),
    ]
    after = {t: ask(f"select xmin::text, * from {t} order by 2") for t in ("books", "people")}  # noqa: S608
    assert after["people"] == before["people"]
    changed = {row[1] for row in set(after["books"]) - set(before["books"])}
    assert changed == {first + 2, first + 3}
    # The filter, its count and the small table behind it know about it.
    assert ask(count) == [("4",)]
    assert ask(
        "select search_catalogue() -> 'counts' -> 'extras' ->> 'summary',"
        " (select count(*) from book_filters f join books b on b.id = f.book_id"
        "  where f.has_summary <> (b.summary is not null))"
    ) == [("4", 0)]
    assert ask("select status, counts from pipeline_runs order by id desc limit 1") == [
        ("succeeded", {"removed": 2})
    ]
    assert remove_summaries(URL, wrong) == 0


def test_a_repair_touches_only_the_wrong_books() -> None:
    first = FIRST_OPEN_LIBRARY_ID
    load(catalogue(3))
    load(scans(40))
    everything = "select id, xmin::text, scan_id from books order by id"
    before = ask(everything)

    # Book 2 gets another scan, in another language. Book 3 goes, and its writer too.
    new = replace(scans(2).books[1], scan_id="right", print_year=1760, language="de", popularity=9)
    repair(URL, Catalogue([new], [scans(2).people[1]], first), [first + 3])

    after = ask(everything)
    assert [row for row in after if row not in before] == [(first + 2, after[4][1], "right")]
    assert {row[0] for row in before} - {row[0] for row in after} == {first + 3}
    assert ask(
        "select b.print_year, b.language, f.print_year, f.language, f.popularity"
        " from books b join book_filters f on f.book_id = b.id where b.source_id = 'OL2W'"
    ) == [(1760, "de", 1760, "de", 9)]
    assert ask("select count(*), count(*) filter (where id = 1000000003) from people") == [(42, 0)]
    assert ask("select count(*) from book_people") == [(42,)]
    assert ask("select counts ->> 'books' from catalogue_stats") == [("42",)]
    assert ask("select search_catalogue('old book 3') ->> 'total'") == [("0",)]
    assert ask("select name, status, counts from pipeline_runs order by id desc limit 1") == [
        ("repair", "succeeded", {"changed": 1, "removed": 1})
    ]


def test_a_repair_that_goes_wrong_changes_nothing() -> None:
    first = FIRST_OPEN_LIBRARY_ID
    load(catalogue(3))
    load(scans(40))
    nothing = Catalogue([], [], first)
    with pytest.raises(CatalogueShrankError):
        repair(URL, nothing, [first + 1, first + 2])  # 5% of the books
    with pytest.raises(ValueError, match="other source"):
        repair(URL, nothing, [1])
    assert ask("select count(*) from books") == [(43,)]


def test_an_adult_book_is_saved_as_one() -> None:
    new = catalogue(3)
    new.books[0] = replace(new.books[0], is_adult=True)
    load(new)
    assert ask("select book_id from book_filters where is_adult") == [(1,)]
    # The old search hides it until the new site is live. The new one doesn't.
    assert ask("select search_catalogue() ->> 'total', search_books() ->> 'total'") == [("2", "3")]


def test_new_rules_change_only_genres_and_uncertain_years() -> None:
    first = FIRST_OPEN_LIBRARY_ID
    old = scans(3)
    load(old)
    tidy(URL)
    new = Catalogue(
        [replace(old.books[0], genres=(BY_ID["drama"],)), *old.books[1:]],
        [old.people[0], replace(old.people[1], years_are_guess=True), old.people[2]],
        first,
    )
    changes = sort_again(URL, new)
    assert changes == [
        Change("genre", first + 1, "Old book 1", "Poète 1", "poetry", "drama"),
        Change("uncertain years", first + 2, "Poète 2", "", "", ""),
    ]
    assert sort_again(URL, new) == []
    assert ask("select id from books where primary_genre = 'drama'") == [(first + 1,)]
    assert ask("select book_id from book_search where search_words @@ 'drama'") == [(first + 1,)]
    assert ask("select id from people where years_are_guess") == [(first + 2,)]

    adult = replace(old.books[2], genres=(BY_ID["adult"],), is_adult=True)
    assert [change.id for change in sort_again(URL, Catalogue([adult], []))] == [first + 3]
    assert ask("select book_id from book_filters where is_adult") == [(first + 3,)]
    assert ask("select id from books where primary_genre = 'adult'") == [(first + 3,)]
    assert ask("select book_id from book_search where search_words @@ 'erotica'") == [(first + 3,)]


def test_corrections_touch_only_the_books_on_the_lists() -> None:
    first = FIRST_OPEN_LIBRARY_ID
    ours = catalogue(5)
    ours.books[4] = replace(ours.books[4], language="gla")
    # Book 2 is by the writer of book 1, who stays when book 1 goes.
    ours.books[1] = replace(ours.books[1], credits=ours.books[0].credits)
    ours.people[:] = [person for person in ours.people if person.id != 2]
    load(ours)
    load(scans(5))
    tables = {"books": "id", "book_filters": "book_id", "people": "id", "book_people": "book_id"}
    read = "select {1}, to_jsonb(t) from {0} t order by 1, 2"
    before = {table: ask(read.format(table, key)) for table, key in tables.items()}

    changes = correct(
        URL,
        gone=[1, first + 1, 99],  # 99 isn't listed
        adult=[3, first + 3, 98],
        languages={
            first + 2: Language("scan2", "fr", "de"),
            first + 3: Language("scan3", "fr", "la"),
            first + 4: Language("another scan", "fr", "de"),
            first + 5: Language("scan5", "en", "de"),  # it is not marked English any more
        },
    )

    assert changes == [
        Change("removed", 1, "Book 1", "W1 Writer", "", ""),
        Change("adult", 3, "Book 3", "W3 Writer", "no", "yes"),
        Change("language code", 5, "Book 5", "W5 Writer", "gla", "gd"),
        Change("removed", first + 1, "Old book 1", "Poète 1", "", ""),
        Change("language", first + 2, "Old book 2", "Poète 2", "fr", "de"),
        Change("adult", first + 3, "Old book 3", "Poète 3", "no", "yes"),
        Change("language", first + 3, "Old book 3", "Poète 3", "fr", "la"),
    ]
    after = {table: ask(read.format(table, key)) for table, key in tables.items()}
    changed = {
        table: {row[0] for row in before[table] if row not in after[table]} for table in tables
    }
    assert changed == {
        "books": {1, 5, first + 1, first + 2, first + 3},
        "book_filters": {1, 3, 5, first + 1, first + 2, first + 3},
        "people": {first + 1},
        "book_people": {1, first + 1},
    }
    assert all(
        len(after[table]) == len(before[table]) - n
        for table, n in {"books": 2, "book_filters": 2, "people": 1, "book_people": 2}.items()
    )
    assert ask("select id, language from books where language <> 'en' order by id") == [
        (5, "gd"),
        *((first + 2, "de"), (first + 3, "la"), (first + 4, "fr"), (first + 5, "fr")),
    ]
    assert ask(
        "select count(*) from books b join book_filters f on f.book_id = b.id"
        " where b.language <> f.language"
    ) == [(0,)]
    assert ask("select book_id from book_filters where is_adult order by 1") == [(3,), (first + 3,)]
    assert ask(
        "select counts ->> 'books', search_catalogue() ->> 'total',"
        " search_catalogue(adult => true) ->> 'total' from catalogue_stats"
    ) == [("8", "6", "8")]
    assert ask("select name, status, counts from pipeline_runs order by id desc limit 1") == [
        ("corrections", "succeeded", {"removed": 2, "adult": 2, "language": 2, "language code": 1})
    ]
    assert (
        correct(URL, [1, first + 1], [3, first + 3], {first + 2: Language("scan2", "fr", "de")})
        == []
    )


def test_reads_back_titles_and_scans() -> None:
    load(catalogue(2))
    load(scans(2))
    assert sorted(gutenberg_titles(URL)) == [("Book 1", ["W1 Writer"]), ("Book 2", ["W2 Writer"])]
    assert sorted(scan_ids(URL)) == ["scan1", "scan2"]
    first = FIRST_OPEN_LIBRARY_ID
    assert scans_we_open(URL) == {first + 1: "scan1", first + 2: "scan2"}


def test_stops_before_the_database_is_full(monkeypatch: pytest.MonkeyPatch) -> None:
    load(catalogue())
    monkeypatch.setattr(loader, "MAX_MEGABYTES", 1)
    with pytest.raises(DatabaseTooBigError):
        load(scans())
    assert ask("select count(*) from books") == [(40,)]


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
