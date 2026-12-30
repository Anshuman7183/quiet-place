import pytest

from quiet_place_pipeline.genres import GENRES, OTHER, genres_of


def ids(
    shelves: tuple[str, ...] = (), subjects: tuple[str, ...] = (), classes: tuple[str, ...] = ()
) -> list[str]:
    return [genre.id for genre in genres_of(subjects, book_classes=classes, shelves=shelves)]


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
        # Bugs found on the live site on 28 December 2026. Real shelves and subjects.
        pytest.param(
            ("Category: History - Ancient", "Category: History - Warfare"),
            ("Military art and science -- Early works to 1800", "War -- Early works to 1800"),
            ("U",),
            "war-and-military",  # was Arts and Music, because of the word "art"
            id="The Art of War",
        ),
        pytest.param(
            ("Opera", "Movie Books", "Category: Novels", "Category: Classics of Literature"),
            (
                "Historical fiction",
                "War stories",
                "Aristocracy (Social class) -- Russia -- Fiction",
            ),
            ("PG",),
            "classics",  # was Drama, because of the shelf "Opera"
            id="War and Peace",
        ),
        pytest.param(
            ("US Civil War", "Children's History", "Category: Biographies")
            + ("Category: History - American", "Category: History - Warfare"),
            ("Generals -- United States -- Biography", "Presidents -- United States -- Biography")
            + ("United States -- History -- Civil War, 1861-1865 -- Campaigns",)
            + ("Mexican War, 1846-1848 -- Personal narratives",),
            ("E660",),
            "biography",  # was Children, because of the shelf "Children's History"
            id="Personal Memoirs of U. S. Grant",
        ),
        # Mistakes in the list of 100 random books of Stage 2B. Real subjects and classes.
        pytest.param((), ("Fungi",), (), "science-and-nature", id="British fungus-flora"),
        pytest.param(
            (),
            ("Stories, plots", "Chronology"),
            ("PR1924",),
            "essays-and-magazines",
            id="a study of Chaucer",
        ),
        pytest.param(
            (),
            ("Operas", "Stories, plots"),
            ("MT95",),
            "arts-and-music",
            id="First aid to the opera-goer",
        ),
        pytest.param((), ("Ballets", "Stories, plots"), (), "drama", id="the text of an opera"),
        pytest.param(
            (),
            ("Adaptations", "Stories, plots"),
            ("PR2877",),
            "novels-and-stories",
            id="Tales from Shakespeare",
        ),
        pytest.param(
            (),
            ("Medicine", "Religion", "Physicians", "English prose literature", "Christian ethics"),
            (),
            "essays-and-magazines",
            id="the works of Sir Thomas Browne",
        ),
        pytest.param(
            (),
            ("Stroke", "Cerebrovascular disease", "Prayers", "Catholicism", "Prevention"),
            (),
            "religion",
            id="a prayer to Saint Andrew Avellino",
        ),
        pytest.param(
            (),
            ("Epitaphs", "Epitaphs -- Great Britain"),
            ("PN6291",),
            "history",
            id="a collection of epitaphs",
        ),
        pytest.param((), ("Anecdotes",), ("PN6261",), "humour", id="a book of anecdotes"),
    ],
)
def test_main_genre(
    shelves: tuple[str, ...], subjects: tuple[str, ...], classes: tuple[str, ...], main: str
) -> None:
    assert ids(shelves, subjects, classes)[0] == main


def test_a_book_can_have_several_genres() -> None:
    found = ids(("Category: Poetry",), ("Indic poetry -- Translations into English",), ("PK",))
    assert found == ["poetry", "india-and-asia"]


def test_every_genre_has_its_own_number() -> None:
    numbers = [genre.number for genre in (*GENRES, OTHER)]
    assert len(set(numbers)) == len(numbers)
    assert max(numbers) < 63  # the numbers are bits of one 64-bit integer


def test_library_classes_with_numbers() -> None:
    # PZ3 is a novel for adults. PZ7 is a book for children.
    assert ids(subjects=("Fiction",), classes=("PZ3",)) == ["novels-and-stories"]
    assert ids(subjects=("Fiction",), classes=("PZ7",))[0] == "children"


def test_inspiration_leaves_fiction_out() -> None:
    assert ids(subjects=("Conduct of life",), classes=("BJ",)) == [
        "inspiration-and-self-improvement"
    ]
    assert "inspiration-and-self-improvement" not in ids(subjects=("Conduct of life -- Fiction",))


def test_early_books_get_an_extra_genre() -> None:
    old = genres_of(["Medicine"], print_year=1799)
    assert [genre.id for genre in old] == ["health-and-medicine", "rare-and-early-books"]
    assert [genre.id for genre in genres_of([], print_year=1799)] == ["rare-and-early-books"]
    assert [genre.id for genre in genres_of([], print_year=1800)] == ["other"]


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
