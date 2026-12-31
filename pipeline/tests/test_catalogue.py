from dataclasses import replace

import pytest

from quiet_place_pipeline.catalogue import Book, Credit, Person, build, famous_ids, writer_year
from quiet_place_pipeline.genres import ADULT
from quiet_place_pipeline.gutenberg import RawBook, RawPerson

RECORD = RawBook(
    id=1,
    type="Text",
    title="A Book",
    release_date=None,
    rights="Public domain in the USA.",
    downloads=0,
    languages=["en"],
)


def book_with(code: str) -> Book:
    """A book by a long-dead author, and a second person whose years are unknown."""
    record = replace(
        RECORD,
        people=[
            RawPerson(1, "Old, Author", "creator", 1830, 1890),
            RawPerson(2, "Second, Person", code, None, None),
        ],
    )
    return build([record], [{"Text#": "1", "Authors": "Old, Author, 1830-1890"}], 2026).books[0]


@pytest.mark.parametrize(
    ("code", "role"),
    [("aui", "contributor"), ("ctb", "contributor"), ("ann", "contributor"), ("com", "editor")],
)
def test_everyone_who_wrote_some_of_the_words_counts(code: str, role: str) -> None:
    book = book_with(code)
    assert [credit.role for credit in book.credits] == ["author", role]
    assert book.host_status == "link_only"


def test_a_role_we_have_never_seen_counts() -> None:
    assert book_with("xyz").host_status == "link_only"


@pytest.mark.parametrize("code", ["ill", "art", "egr", "pht", "pbl", "prt"])
def test_picture_makers_and_printers_do_not_count(code: str) -> None:
    book = book_with(code)
    assert [credit.role for credit in book.credits] == ["author", "other"]
    assert book.host_status == "eligible"


def test_the_weekly_job_does_not_bring_back_a_removed_book() -> None:
    # "The Romance of Lust" and its writer stay away, though Gutenberg lists them.
    removed = replace(RECORD, id=30254, people=[RawPerson(9, "Nobody", "creator", None, None)])
    result = build([RECORD, removed], [], 2026)
    assert [book.id for book in result.books] == [1]
    assert result.people == []


def test_the_weekly_job_marks_adult_books() -> None:
    kama_sutra = replace(RECORD, id=27827, subjects=["Sexology"])
    new = replace(RECORD, id=999_999, subjects=["Erotic stories"])
    ulysses = replace(RECORD, id=4300, bookshelves=["Erotic Fiction"])
    books = build([RECORD, kama_sutra, new, ulysses], [], 2026).books
    assert [book.is_adult for book in books] == [False, True, True, False]
    assert [book.genres == (ADULT,) for book in books] == [False, True, True, False]


def test_a_language_has_one_code() -> None:
    gaelic = replace(RECORD, languages=["gla"])
    assert build([gaelic], [], 2026).books[0].language == "gd"


@pytest.mark.parametrize(
    ("credits", "year"),
    [
        ([Credit(1, "author", 1775, 1817)], 1815),
        ([Credit(1, "author", 1795, 1821)], 1821),  # Keats died at 26
        ([Credit(1, "author", -70, -19)], -30),
        ([Credit(1, "author", None, 1820)], 1800),
        ([Credit(1, "translator", 1850, None), Credit(2, "author", 1700, None)], 1740),
        ([Credit(1, "translator", 1850, None), Credit(2, "author", None, None)], None),
        ([Credit(1, "other", 1850, None)], None),
        ([], None),
    ],
)
def test_writer_year(credits: list[Credit], year: int | None) -> None:
    assert writer_year(credits) == year


def test_famous_books_are_313_different_books() -> None:
    assert len(famous_ids()) == 313
    assert {7164, 2388, 60, 1448, 1515, 1531, 1532} <= famous_ids()  # added by hand
    assert {1522, 1540, 2610, 78, 159, 935} <= famous_ids()
    assert {1342, 84, 2701} <= famous_ids()  # Austen, Shelley, Melville


def test_an_uncertain_year_of_death_is_shown_but_does_not_count_for_copyright() -> None:
    writer = RawPerson(1, "Doe, Jane", "creator", 1860, 1900)
    record = replace(RECORD, people=[writer])

    def one(years: str) -> tuple[Person, str]:
        result = build(
            [record], [{"Text#": str(record.id), "Authors": f"Doe, Jane, {years}"}], 2026
        )
        return result.people[0], result.books[0].host_status

    certain, status = one("1860-1900")
    assert (certain.death_year, certain.years_are_guess, status) == (1900, False, "eligible")
    guess, status = one("1860-1900?")
    assert (guess.death_year, guess.years_are_guess, status) == (1900, True, "link_only")
    assert one("1860?-1900")[0].years_are_guess
