import pytest

from quiet_place_pipeline.catalogue import Book, Credit, build, famous_ids, writer_year
from quiet_place_pipeline.gutenberg import RawBook, RawPerson


def book_with(code: str) -> Book:
    """A book by a long-dead author, and a second person whose years are unknown."""
    record = RawBook(
        id=1,
        type="Text",
        title="A Book",
        release_date=None,
        rights="Public domain in the USA.",
        downloads=0,
        languages=["en"],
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
