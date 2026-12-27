import pytest

from quiet_place_pipeline.catalogue import Book, build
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
