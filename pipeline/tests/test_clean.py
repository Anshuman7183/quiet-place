import pytest

from quiet_place_pipeline.clean import (
    certain_years,
    clean_summary,
    clean_title,
    display_name,
    downloaded_by_robots,
    reading_ease_score,
    sort_key,
)
from quiet_place_pipeline.gutenberg import RawBook, RawPerson


@pytest.mark.parametrize(
    ("original", "expected"),
    [
        ("Carroll, Lewis", "Lewis Carroll"),
        ("Yeats, W. B. (William Butler)", "W. B. Yeats"),
        ("Voltaire", "Voltaire"),
        ("Goethe, Johann Wolfgang von", "Johann Wolfgang von Goethe"),
        ("Aulnoy, Madame d' (Marie-Catherine)", "Madame d'Aulnoy"),
        ("Doyle, Arthur Conan, Sir", "Sir Arthur Conan Doyle"),
        ("Gaskell, Elizabeth Cleghorn, Mrs.", "Mrs. Elizabeth Cleghorn Gaskell"),
        ("King, Martin Luther, Jr.", "Martin Luther King, Jr."),
        ("Leonardo, da Vinci", "Leonardo da Vinci"),
        ("Pliny, the Elder", "Pliny the Elder"),
        ("Victoria, Queen of Great Britain", "Victoria, Queen of Great Britain"),
        ("Patrick, Saint", "Saint Patrick"),
        ("Teresa, of Avila, Saint", "Saint Teresa of Avila"),
        ("Tennyson, Alfred Tennyson, Baron", "Alfred Tennyson"),
        ("Wellington, Arthur Wellesley, Duke of", "Arthur Wellesley, Duke of Wellington"),
        ("Marie, de France, active 12th century", "Marie de France"),
        ("Adlington, William, active 1566", "William Adlington"),
        ("American Tract Society", "American Tract Society"),
    ],
)
def test_display_name(original: str, expected: str) -> None:
    assert display_name(original) == expected


@pytest.mark.parametrize(
    ("original", "expected"),
    [
        ("A Voyage to the Moon\r\nWith Some Account", "A Voyage to the Moon: With Some Account"),
        ("The Little Pilgrim.\nStories", "The Little Pilgrim. Stories"),
        ("Saved at sea : $b a lighthouse story", "Saved at sea: a lighthouse story"),
        ("Punchinello,  No. 23", "Punchinello, No. 23"),
        ("Gitanjali", "Gitanjali"),
    ],
)
def test_clean_title(original: str, expected: str) -> None:
    assert clean_title(original) == expected


def death_year_kept(rdf_year: int | None, csv_entry: str, name: str = "Poe, Edgar") -> int | None:
    book = RawBook(
        1, "Text", "T", None, "", 0, ["en"], [RawPerson(7, name, "creator", 1, rdf_year)]
    )
    return certain_years([book], [{"Text#": "1", "Authors": csv_entry}]).deaths.get(7)


def test_a_year_both_files_agree_on_is_certain() -> None:
    assert death_year_kept(1849, "Poe, Edgar, 1809-1849") == 1849
    assert death_year_kept(1849, "Poe, Edgar, 1809?-1849 [Translator]") == 1849
    assert death_year_kept(1849, "Poe, Edgar, -1849") == 1849


@pytest.mark.parametrize(
    "csv_entry",
    [
        "Poe, Edgar, 1809-1849?",  # a guess
        "Poe, Edgar, 1809-",  # still open
        "Poe, Edgar, 1809-1850",  # the files disagree
        "Poe, Edgar, active 1809-1849",  # working years, not a lifetime
        "Poe, Edgar",
        "Someone, Else, 1809-1849",
        "",
    ],
)
def test_any_doubt_means_unknown(csv_entry: str) -> None:
    assert death_year_kept(1849, csv_entry) is None


def test_bce_years() -> None:
    assert death_year_kept(-19, "Virgil, 71 BCE-20 BCE", "Virgil") == -19
    assert death_year_kept(-287, "Theophrastus, 372? BCE-286? BCE", "Theophrastus") is None


@pytest.mark.parametrize(
    ("rdf_year", "csv_entry", "is_certain"),
    [
        (1809, "Poe, Edgar, 1809-1849", True),
        (1809, "Poe, Edgar, 1809-1849?", True),
        (1809, "Poe, Edgar, 1809-", True),
        (1809, "Poe, Edgar, 1809?-1849", False),
        (1809, "Poe, Edgar, 1810-1849", False),
        (1809, "Poe, Edgar, -1849", False),
        (-70, "Poe, Edgar, 71 BCE-20 BCE", True),
        (-620, "Poe, Edgar, 621? BCE-565? BCE", False),
    ],
)
def test_birth_years(rdf_year: int, csv_entry: str, is_certain: bool) -> None:
    person = RawPerson(7, "Poe, Edgar", "creator", rdf_year, None)
    book = RawBook(1, "Text", "T", None, "", 0, ["en"], [person])
    births = certain_years([book], [{"Text#": "1", "Authors": csv_entry}]).births
    assert (7 in births) is is_certain


def test_no_death_year_stays_unknown() -> None:
    assert death_year_kept(None, "Poe, Edgar, 1809-1849") is None


def test_summary_says_when_it_was_made_automatically() -> None:
    text = "A story. (This is an automatically generated summary.)"
    assert clean_summary(text) == ("A story.", "gutenberg_automatic")
    assert clean_summary("Written by a person.") == ("Written by a person.", "gutenberg")
    assert clean_summary(None) == (None, None)


def test_reading_ease_score() -> None:
    assert reading_ease_score("Reading ease score: 81.8 (6th grade). Easy to read.") == 81.8
    assert reading_ease_score("Reading ease score: -3.2 (Professional level).") == -3.2
    assert reading_ease_score(None) is None


@pytest.mark.parametrize(
    ("title", "key"),
    [
        ("The Iliad", "iliad"),
        ("“A Tale of Two Cities”", "tale of tw"),
        ("Émile", "emile"),
        ("Anna Karenina", "anna karen"),
        ("The", "the"),
    ],
)
def test_sort_key(title: str, key: str) -> None:
    assert sort_key(title, 10) == key


def test_finds_a_run_of_books_that_a_robot_downloaded() -> None:
    readers = {number: 300 + number % 7 for number in range(1, 50)}
    robots = {number: 24_000 + number * 10 for number in range(50, 80)}
    odd = {60: 250, 65: 47_001}  # one that was skipped, and one that people read too
    later = {number: 300 for number in range(80, 120)}
    found = downloaded_by_robots({**readers, **robots, **odd, **later})
    assert found == set(range(50, 80)) - {60}


def test_popular_books_next_to_each_other_are_not_robots() -> None:
    # The real counts of the books 35 to 46 on 27 December 2026.
    popular = [27_738, 17_678, 996, 1_612, 1_127, 396]
    popular += [31_979, 24_650, 71_859, 2_485, 31_124, 28_618]
    assert not downloaded_by_robots(dict(enumerate(popular, 35)))
