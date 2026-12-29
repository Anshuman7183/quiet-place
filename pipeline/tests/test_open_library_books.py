from collections import Counter
from collections.abc import Iterable
from dataclasses import replace
from pathlib import Path

import duckdb
import pytest

from quiet_place_pipeline.open_library_books import (
    Author,
    Shelf,
    Work,
    candidates,
    choose,
    clean_description,
    clean_subjects,
    clean_title,
    problem,
    surname,
    to_catalogue,
)

GOOD = Work(
    number=7,
    title="A Voyage to the Moon",
    authors=(Author(1, "Mary Grey", 1850, 1910),),
    language="en",
    print_year=1895,
    scan_id="voyagetomoon00grey",
    subjects=("Voyages and travels",),
)


def test_a_good_work_has_no_problem() -> None:
    assert problem(GOOD) is None


@pytest.mark.parametrize(
    ("change", "reason"),
    [
        ({"title": ""}, "no title"),
        ({"authors": ()}, "no named author"),
        ({"language": "und"}, "no language"),
        ({"subjects": ()}, "no subject"),
        ({"has_isbn": True}, "ISBN"),
        ({"has_isbn": True, "print_year": 1900, "scan_id": "cihm_1"}, "ISBN"),
        ({"authors": (Author(1, "Mary Grey", 1885, None),)}, "before the author"),
        ({"print_year": 1800, "authors": (Author(1, "M", None, None),)}, "round year"),
        ({"publishers": '["Stan Lee presents"]'}, "publisher is newer"),
        ({"title": "Farm machines, 1956-1994"}, "later year"),
        ({"title": "Les pr©♭cieuses"}, "damaged"),
        ({"title": "Novi pisni pro hromads £ki spravy"}, "damaged"),
        ({"title": "Les po\u0131emes"}, "damaged"),
        ({"title": "Annual report of the harbour"}, "report"),
        ({"title": "By-laws of the chess club"}, "report"),
        ({"title": "Roses for 1895", "subjects": ("Roses", "Catalogs")}, "report"),
    ],
)
def test_problems(change: dict[str, object], reason: str) -> None:
    assert reason in (problem(replace(GOOD, **change)) or "")  # type: ignore[arg-type]


def test_an_old_canadian_book_may_have_an_isbn() -> None:
    # Libraries gave their microfilm copies of old books an ISBN.
    assert problem(replace(GOOD, has_isbn=True, scan_id="cihm_12345")) is None


@pytest.mark.parametrize(
    ("title", "author"),
    [
        ("The adventures of Tom Sawyer", "Mark Twain"),
        ("Adventures of Tom Sawyer: a story for boys", "Twain, Mark"),
        ("War and peace", "Leo Tolstoi"),  # another spelling of the same name
        ("Poems", "Emily Dickinson"),
        ("Moby Dick. 1/2", "Melville, Herman"),
        ("Dickinson's Poems", "Emily Dickinson"),
        ("War and peace", "Лев Толстой"),  # another alphabet
    ],
)
def test_finds_books_we_already_have(title: str, author: str) -> None:
    shelf = Shelf()
    shelf.add("The Adventures of Tom Sawyer, Complete", ["Mark Twain"])
    shelf.add("War and Peace", ["graf Leo Tolstoy"])
    shelf.add("Poems", ["Emily Dickinson"])
    shelf.add("Moby Dick; Or, The Whale", ["Herman Melville"])
    assert shelf.has(title, [author])


@pytest.mark.parametrize(
    ("title", "author"),
    [
        ("Poems of passion", "Emily Dickinson"),  # "Poems" is too short to be a start
        ("The Adventures of Tom Sawyer", "Jane Austen"),
        ("The Prince and the Pauper", "Mark Twain"),
        ("...", "Mark Twain"),
    ],
)
def test_keeps_other_books(title: str, author: str) -> None:
    shelf = Shelf()
    shelf.add("Poems", ["Emily Dickinson"])
    shelf.add("The Adventures of Tom Sawyer", ["Mark Twain"])
    assert not shelf.has(title, [author])


@pytest.mark.parametrize(
    ("name", "last"),
    [
        ("Sir Walter Scott", "scott"),
        ("Scott, Walter, Sir", "scott"),
        ("Alexandre Dumas père", "dumas"),
        ("Voltaire", "voltaire"),
        ("Émile Zola", "zola"),
    ],
)
def test_surname(name: str, last: str) -> None:
    assert surname(name) == last


def test_chooses_the_best_works_and_every_book_in_an_indian_language() -> None:
    works = [
        replace(GOOD, number=1, title="Read by nobody"),
        replace(GOOD, number=2, title="Read by many", views=900, editions=12),
        replace(GOOD, number=3, title="With a description", description="About the moon. " * 9),
        replace(GOOD, number=4, title="Gita", language="sa"),
        replace(GOOD, number=5, title="Read by many", views=100),
        replace(GOOD, number=6, title="Tom Sawyer", authors=(Author(2, "Mark Twain", 1835, 1910),)),
        replace(GOOD, number=8, title="By-laws"),
    ]
    ours = Shelf()
    ours.add("Tom Sawyer", ["Mark Twain"])
    reasons: Counter[str] = Counter()
    assert [work.number for work in choose(works, ours, 3, reasons)] == [4, 2, 3]
    assert reasons == {
        "we already have it from Gutenberg": 1,
        "report, catalogue, law or list": 1,
        "the same work twice in Open Library": 1,
        "good, but not among the best": 1,
    }


def test_a_book_in_an_indian_language_needs_no_subject() -> None:
    # Its library class says religion, but no other genre than India and Asia is guessed.
    book = replace(GOOD, title="Tiruvacakam", language="ta", subjects=(), classes=("BL1245",))
    chosen = choose([book], Shelf(), 1, Counter())
    assert [genre.id for genre in chosen[0].genres] == ["india-and-asia"]

    # Every other rule is the same.
    assert "no named author" in (problem(replace(book, authors=())) or "")
    assert "ISBN" in (problem(replace(book, has_isbn=True)) or "")
    ours = Shelf()
    ours.add("Tiruvacakam", ["Mary Grey"])
    assert choose([book, replace(book, number=8)], ours, 2, Counter()) == []


def test_the_ids_can_never_be_gutenberg_numbers() -> None:
    catalogue = to_catalogue(choose([GOOD], Shelf(), 1, Counter()))
    book = catalogue.books[0]
    assert (book.id, catalogue.people[0].id) == (1_000_000_007, 1_000_000_001)
    assert (book.scan_id, book.print_year, book.writer_year) == ("voyagetomoon00grey", 1895, 1890)
    assert book.author_key == "grey Mary Grey"
    assert book.host_status == "link_only"
    assert [genre.id for genre in book.genres] == ["travel"]


def test_tidies_titles_subjects_and_descriptions() -> None:
    assert clean_title("the  moon /", "a poem.") == "The moon: a poem."
    assert clean_title("10606 chan'dammakadha", None) == "Chan'dammakadha"
    assert clean_title("Poems [microform]", "poems") == "Poems"
    assert clean_subjects(["Poetry.", "poetry", "Accessible book", "Moon"]) == ("Poetry", "Moon")
    assert clean_subjects(["BODY, MIND & SPIRIT", "USA"]) == ("Body, Mind & Spirit", "USA")

    story = "A traveller builds a ship and flies to the moon, where nothing is what it seems to be."
    assert clean_description(f"{story} [Moon](https://x.test)") == f"{story} Moon"
    assert clean_description(f"{story}\n\n----------\nAlso in: [Works](/works/OL1W)") == story
    assert clean_description("Book digitized by Google from the library of Oxford. " * 3) is None
    assert clean_description("204 p.") is None
    assert clean_description(None) is None


def write(folder: Path, name: str, columns: str, rows: Iterable[tuple[object, ...]]) -> None:
    db = duckdb.connect()
    db.execute(f"create table t ({columns})")
    marks = ", ".join("?" for _ in columns.split(","))
    db.executemany(f"insert into t values ({marks})", rows)  # noqa: S608
    db.execute(f"copy t to '{(folder / name).as_posix()}.parquet' (format parquet)")


def test_reads_the_best_open_scan_of_each_work(tmp_path: Path) -> None:
    edition = "key text, title text, subtitle text, work_key text, author_keys text, ocaid text"
    edition += ", year int, languages text, subjects text, publishers text, description text"
    edition += ", lc_classifications text, has_isbn boolean"
    rest = ('["eng"]', '["Moon"]', None, None, '["PS1234 .M6"]', False)
    second = ('["fre"]', '["Lune"]', None, None, None, False)
    write(
        tmp_path,
        "editions",
        edition,
        [
            # A second record of the same scan. The first key wins, in every run.
            ("/e/9", "Moon", None, "/works/OL7W", None, "moonbook01grey", 1891, *second),
            ("/e/1", "Moon", None, "/works/OL7W", None, "moonbook02grey", 1890, *rest),
            ("/e/2", "Moon", None, "/works/OL7W", None, "moonbook01grey", 1891, *rest),
            ("/e/3", "Moon", None, "/works/OL7W", None, "borrow00grey", 1889, *rest),
            ("/e/4", "Sun", None, "/works/OL8W", None, "onlytoborrow00grey", 1889, *rest),
        ],
    )
    work = "key text, title text, subtitle text, author_keys text, description text"
    work += ", subjects text, lc_classifications text"
    keys = '["/authors/OL2A", "/authors/OL3A"]'
    write(
        tmp_path,
        "works",
        work,
        [
            ("/works/OL7W", "The Moon", "a story", keys, None, '["Travel"]', None),
            ("/works/OL8W", "The Sun", None, keys, None, None, None),
        ],
    )
    write(
        tmp_path,
        "authors",
        "key text, name text, birth_date text, death_date text",
        [
            ("/authors/OL2A", "Mary Grey", "ca. 1850", "3 May 1910"),
            ("/authors/OL3A", "Cicero", "106 B.C.", None),
        ],
    )
    write(tmp_path, "edition_counts", "work_key text, editions int", [("/works/OL7W", 5)])
    write(tmp_path, "reader_counts", "work_key text, readers int", [("/works/OL7W", 2)])
    scans = tmp_path / "scans.csv"
    scans.write_text(
        "identifier,month,downloads,title,creator\n"
        "moonbook02grey,90,9000,The Moon,Mary Grey\n"
        "moonbook01grey,900,960,The Moon,Mary Grey\n"
    )

    # Volume 1 is better than volume 2, and a scan that is not on the list is not open.
    assert list(candidates(tmp_path, scans)) == [
        Work(
            number=7,
            title="The Moon: a story",
            authors=(Author(2, "Mary Grey", 1850, 1910), Author(3, "Cicero", -106, None)),
            language="en",
            print_year=1891,
            scan_id="moonbook01grey",
            subjects=("Travel", "Moon"),
            classes=("PS1234",),
            editions=5,
            readers=2,
            views=40,  # not 900: most of 960 views in one month is a robot
        )
    ]
