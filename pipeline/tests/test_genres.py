import pytest

from quiet_place_pipeline.genres import GENRES, OTHER, genres_of


def ids(
    shelves: tuple[str, ...] = (), subjects: tuple[str, ...] = (), classes: tuple[str, ...] = ()
) -> list[str]:
    return [genre.id for genre in genres_of(shelves, subjects, classes)]


# Shelf, subject and class names are Gutenberg's. The combinations are shortened.
@pytest.mark.parametrize(
    ("shelves", "subjects", "classes", "main"),
    [
        pytest.param(
            ("Category: Mythology, Legends & Folklore", "Category: Novels", "Gothic Fiction"),
            ("Horror tales", "Science fiction"),
            ("PR",),
            "horror-and-gothic",
            id="Frankenstein",
        ),
        pytest.param(
            ("Category: Novels", "Category: Crime, Thrillers and Mystery"),
            ("Detective and mystery stories, English",),
            ("PR",),
            "mystery-and-crime",
            id="Sherlock Holmes",
        ),
        pytest.param(
            ("Category: Poetry", "Category: Religion/Spirituality"),
            ("Indic poetry -- Translations into English",),
            ("PK",),
            "poetry",
            id="Gitanjali",
        ),
        pytest.param(
            ("L'Illustration", "Category: Plays/Films/Dramas"),
            ("Illustrated periodicals -- France",),
            ("AP",),
            "essays-and-magazines",
            id="a magazine that prints plays",
        ),
        pytest.param(
            ("Category: Travel Writing", "Category: History - Other"),
            ("Sudan -- Description and travel",),
            ("DT",),
            "travel",
            id="a journey",
        ),
    ],
)
def test_main_genre(
    shelves: tuple[str, ...], subjects: tuple[str, ...], classes: tuple[str, ...], main: str
) -> None:
    assert ids(shelves, subjects, classes)[0] == main


def test_a_book_can_have_several_genres() -> None:
    found = ids(("Category: Poetry",), ("Indic poetry -- Translations into English",), ("PK",))
    assert found == ["poetry", "india-and-asia"]


def test_a_novel_is_never_shelved_as_history() -> None:
    found = ids(("Category: Novels", "Category: History - American"), (), ("PS",))
    assert found == ["novels-and-stories"]


def test_native_american_books_are_not_filed_under_india() -> None:
    assert "india-and-asia" not in ids((), ("Indians of North America -- History",), ("E011",))


def test_a_book_about_fiction_is_not_fiction() -> None:
    assert ids((), ("English fiction -- History and criticism",), ("PR",)) == [
        "essays-and-magazines"
    ]


def test_a_book_with_no_clues_goes_to_other() -> None:
    assert ids() == [OTHER.id]


def test_genre_ids_are_unique() -> None:
    assert len({genre.id for genre in GENRES}) == len(GENRES)
