import csv
from collections import Counter
from collections.abc import Iterable
from dataclasses import replace
from pathlib import Path

import duckdb
import pytest

from quiet_place_pipeline import cli
from quiet_place_pipeline.catalogue import Catalogue
from quiet_place_pipeline.genres import ADULT
from quiet_place_pipeline.load import Change
from quiet_place_pipeline.open_library_books import (
    CAME_OUT_LATER,
    Author,
    Shelf,
    Work,
    came_out_later,
    candidates,
    choose,
    clean_description,
    clean_subjects,
    clean_title,
    open_files,
    problem,
    surname,
    to_catalogue,
    wrong_scans,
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
        ({"publishers": '["Sahitya Akademi"]'}, "publisher is newer"),
        ({"number": 2950120, "title": "Summerhill"}, "after the limit"),
        ({"number": 278367}, "never be on the site"),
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


def test_marks_adult_books() -> None:
    kama_sutra = replace(GOOD, number=16051857)
    new = replace(GOOD, number=8, subjects=("French Erotic stories",))
    satyricon = replace(GOOD, number=16869516, subjects=("Greek Erotic literature",))
    books = to_catalogue([GOOD, kama_sutra, new, satyricon]).books
    assert [book.is_adult for book in books] == [False, True, True, False]
    assert [book.genres == (ADULT,) for book in books] == [False, True, True, False]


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
        "we have it from Gutenberg, or it may never be on the site": 1,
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


Row = tuple[object, ...]


def dump(folder: Path, editions: list[Row], works: list[Row], scans: list[str]) -> Path:
    """A small dump with invented books, and the folder where it is."""
    edition = "key text, title text, subtitle text, work_key text, author_keys text, ocaid text"
    edition += ", year int, languages text, subjects text, publishers text, description text"
    edition += ", lc_classifications text, has_isbn boolean"
    write(folder, "editions", edition, editions)
    work = "key text, title text, subtitle text, author_keys text, description text"
    write(folder, "works", work + ", subjects text, lc_classifications text", works)
    write(
        folder,
        "authors",
        "key text, name text, birth_date text, death_date text",
        [
            ("/authors/OL2A", "Mary Grey", "ca. 1850", "3 May 1910"),
            ("/authors/OL3A", "Cicero", "106 B.C.", None),
        ],
    )
    write(folder, "edition_counts", "work_key text, editions int", [("/works/OL7W", 5)])
    write(folder, "reader_counts", "work_key text, readers int", [("/works/OL7W", 2)])
    lines = ["identifier,month,downloads,title,creator", *scans]
    (folder / "scans.csv").write_text("\n".join(lines), encoding="utf-8")
    return folder


def test_reads_the_best_open_scan_of_each_work(tmp_path: Path) -> None:
    rest = ('["eng"]', '["Moon"]', None, None, '["PS1234 .M6"]', False)
    second = ('["fre"]', '["Lune"]', None, None, None, False)
    keys = '["/authors/OL2A", "/authors/OL3A"]'
    dump(
        tmp_path,
        editions=[
            # A second record of the same scan. The first key wins, in every run.
            ("/e/9", "Moon", None, "/works/OL7W", None, "moonbook01grey", 1891, *second),
            ("/e/1", "Moon", None, "/works/OL7W", None, "moonbook02grey", 1890, *rest),
            ("/e/2", "Moon", None, "/works/OL7W", None, "moonbook01grey", 1891, *rest),
            ("/e/3", "Moon", None, "/works/OL7W", None, "borrow00grey", 1889, *rest),
            ("/e/4", "Sun", None, "/works/OL8W", None, "onlytoborrow00grey", 1889, *rest),
        ],
        works=[
            ("/works/OL7W", "The Moon", "a story", keys, None, '["Travel"]', None),
            ("/works/OL8W", "The Sun", None, keys, None, None, None),
        ],
        scans=[
            "moonbook02grey,90,9000,The Moon,Mary Grey",
            "moonbook01grey,900,960,The Moon,Mary Grey",
        ],
    )

    # Volume 1 is better than volume 2, and a scan that is not on the list is not open.
    assert list(candidates(open_files(tmp_path, tmp_path / "scans.csv"))) == [
        Work(
            number=7,
            title="The Moon: a story",
            authors=(Author(2, "Mary Grey", 1850, 1910, True), Author(3, "Cicero", -106, None)),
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


def test_corrects_the_language_of_a_scan(tmp_path: Path) -> None:
    # The number, the title of the work, the title of the scan, the scan and its language.
    books = [
        (7, "Братья Карамазовы", "Les frères Karamazov", "karamazov00dost", "fre"),  # right
        (8, "Сёстры", "Сёстры и братья", "sestry00grey", "fre"),
        (9, "Orain", "Orain", "orain00grey", "gla"),
        (10063, "Voyage en Russie", "Voyage", "voyageenrussie01gautiala", "eng"),  # on the list
    ]
    rest = (None, None, None, None, False)
    mary = '["/authors/OL2A"]'
    dump(
        tmp_path,
        editions=[
            (f"/e/{n}", ours, None, f"/works/OL{n}W", None, scan, 1890, f'["{code}"]', *rest)
            for n, _, ours, scan, code in books
        ],
        works=[(f"/works/OL{n}W", work, None, mary, None, None, None) for n, work, *_ in books],
        scans=[f"{scan},9,900,{work},Mary Grey" for _, work, _, scan, _ in books],
    )
    found = {w.number: w.language for w in candidates(open_files(tmp_path, tmp_path / "scans.csv"))}
    assert found == {7: "fr", 8: "ru", 9: "gd", 10063: "fr"}


def books_with_wrong_scans(folder: Path) -> Path:
    """The two favourite scans of the Moon and the only one of the Sun show other books.
    The Archive's title is right for the second one, but its id names another book."""
    mary = '["/authors/OL2A"]'
    rest = ('["Sky"]', None, None, None, False)
    return dump(
        folder,
        editions=[
            ("/e/1", "Moon", None, "/works/OL7W", None, "treatise00law", 1890, '["eng"]', *rest),
            ("/e/2", "Moon", None, "/works/OL7W", None, "moonbook00grey", 1892, None, *rest),
            ("/e/5", "Moon", None, "/works/OL7W", None, "oldmusic00browgoog", 1891, None, *rest),
            ("/e/3", "Sun", None, "/works/OL8W", None, "harbour00dues", 1889, '["eng"]', *rest),
            ("/e/4", "Stars", None, "/works/OL9W", None, "stars00grey", 1891, '["eng"]', *rest),
        ],
        works=[
            ("/works/OL7W", "The Moon", None, mary, None, None, None),
            ("/works/OL8W", "The Sun", None, mary, None, None, None),
            ("/works/OL9W", "The Stars", None, mary, None, None, None),
        ],
        scans=[
            "treatise00law,900,90000,A treatise on contracts,Henry Brown",
            "oldmusic00browgoog,90,9000,The Moon,Mary Grey",
            "moonbook00grey,9,900,The Moon,Mary Grey",
            "harbour00dues,9,900,Rates of the harbour,Henry Brown",
            "stars00grey,9,900,The Stars,Mary Grey",
        ],
    )


def test_a_scan_of_another_book_is_never_chosen(tmp_path: Path) -> None:
    db = open_files(books_with_wrong_scans(tmp_path), tmp_path / "scans.csv")
    assert wrong_scans(db) == {
        (7, "treatise00law"),
        (7, "oldmusic00browgoog"),
        (8, "harbour00dues"),
    }
    # The record of the right scan has no language, but the other one of that work has.
    found = [(w.number, w.scan_id, w.print_year, w.language) for w in candidates(db)]
    assert found == [(7, "moonbook00grey", 1892, "en"), (9, "stars00grey", 1891, "en")]


def test_a_repair_changes_only_the_wrong_books(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    summerhill, moon, sun, stars = (1_000_000_000 + n for n in (2950120, 7, 8, 9))
    shown = {summerhill: "x", moon: "treatise00law", sun: "harbour00dues", stars: "stars00grey"}
    done: list[tuple[list[tuple[int, str | None]], set[int]]] = []

    def scans_we_open(_: str) -> dict[int, str]:
        return shown

    def gutenberg_titles(_: str) -> list[tuple[str, list[str]]]:
        return []

    def repair(_: str, changed: Catalogue, gone: set[int]) -> None:
        done.append(([(b.id, b.scan_id) for b in changed.books], gone))

    for function in (scans_we_open, gutenberg_titles, repair):
        monkeypatch.setattr(cli, function.__name__, function)
    monkeypatch.setenv("PIPELINE_DB_URL", "not used")
    cli.run_repair(books_with_wrong_scans(tmp_path))
    assert done == [([(moon, "moonbook00grey")], {sun, summerhill})]


def test_corrections_are_written_to_a_file(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    changes = [
        Change("removed", 1, "Title", "", "", ""),
        Change("language", 2, "Tītle", "A; B", "en", "fr"),
    ]

    def correct(*_: object) -> list[Change]:
        return changes

    monkeypatch.setattr(cli, "correct", correct)
    monkeypatch.setenv("PIPELINE_DB_URL", "not used")
    cli.run_corrections(tmp_path / "corrections.csv")
    assert (tmp_path / "corrections.csv").read_text(encoding="utf-8").split() == [
        "what,id,title,writers,old,new",
        "removed,1,Title,,,",
        "language,2,Tītle,A;",
        "B,en,fr",
    ]
    # The log is public, so it has only the numbers.
    assert capsys.readouterr().out == "Changed: 1 removed, 1 language\n"


def test_the_list_of_later_books_has_only_later_books() -> None:
    with CAME_OUT_LATER.open(encoding="utf-8", newline="") as file:
        rows = list(csv.DictReader(file))
    assert len(rows) == len(came_out_later())
    assert all(int(row["wrong_year"]) <= 1930 < int(row["year"]) for row in rows)
    assert all(row["how_we_know"] for row in rows)
