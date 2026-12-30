import csv
from pathlib import Path

import pytest

from quiet_place_pipeline import corrections
from quiet_place_pipeline.catalogue import famous_ids
from quiet_place_pipeline.corrections import (
    adult_books,
    is_adult,
    language_of_letters,
    languages_read_by_hand,
    removed_books,
    right_language,
)


def rows(name: str) -> list[dict[str, str]]:
    path = Path(corrections.__file__).with_name(name)
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def test_each_book_is_on_one_list_only() -> None:
    lists = ("removed_books.csv", "adult_books.csv", "not_adult_books.csv")
    ids = [int(row["id"]) for name in lists for row in rows(name)]
    assert len(ids) == len(set(ids))
    assert not famous_ids() & removed_books().keys()


def test_the_lists_have_the_books_the_owner_named() -> None:
    assert {30254, 31284, 25305} <= removed_books().keys()
    assert 27827 in adult_books()  # the Kama Sutra
    assert all(row["reason"] for row in rows("removed_books.csv"))
    assert all(row["how_we_know"] for row in rows("adult_books.csv"))


@pytest.mark.parametrize(
    "subject",
    ["Erotic stories", "Erotic fiction, French", "Russian Erotic stories", "Erotica"]
    + ["Fiction, erotica, general", "Pornography", "Erotic literature -- Early works to 1800"],
)
def test_a_new_book_with_an_erotic_subject_is_adult(subject: str) -> None:
    assert is_adult(999_999, ["Love stories", subject])
    assert not is_adult(6852, [subject])  # Venus in Furs is on the list of exceptions


@pytest.mark.parametrize(
    "subject",
    ["Erotic poetry, Latin", "Love stories", "Prostitution", "Hygiene, Sexual"]
    + ["Erotic literature -- History and criticism", "Pornography -- Law and legislation"],
)
def test_other_subjects_say_nothing(subject: str) -> None:
    assert not is_adult(999_999, [subject])


def test_the_shelf_of_gutenberg_counts_too() -> None:
    assert is_adult(999_999, [], ["Erotic Fiction"])
    assert not is_adult(999_999, [], ["Category: Sexuality & Erotica"])  # also medical books
    assert not is_adult(4300, [], ["Erotic Fiction"])  # Ulysses


def test_every_language_read_by_hand_is_a_change() -> None:
    lines = rows("languages_read_by_hand.csv")
    assert len(lines) == len(languages_read_by_hand())
    assert all(line["wrong"] != line["right"] and line["how_we_know"] for line in lines)
    assert not languages_read_by_hand().keys() & removed_books().keys()


def test_a_language_read_by_hand_is_only_about_that_scan() -> None:
    book, scan = 1_000_010_063, "voyageenrussie01gautiala"
    assert right_language(book, scan, "Voyage en Russie", "en") == "fr"
    assert right_language(book, "anotherscan00gaut", "A trip to Russia", "en") == "en"
    assert right_language(book, scan, "Voyage en Russie", "fr") == "fr"


@pytest.mark.parametrize(
    ("title", "language", "right"),
    [
        ("Братья Карамазовы", "fr", "ru"),
        ("Кобзарь: поезії", "en", "uk"),
        ("Приче", "en", "en"),  # these letters are in every Cyrillic alphabet
        ("Приче", "sr", "sr"),
        ("Қыз Жібек, ыры", "en", "en"),  # Kazakh
        ("雪國の話", "en", "ja"),
        ("アルプスの少女ハイジー", "de", "ja"),
        ("詩經", "en", "en"),  # Chinese or Japanese
        ("한국의 노래", "en", "ko"),
        ("திருக்குறள்", "en", "ta"),
        ("ರಾಮಾಯಣ", "ta", "ta"),  # a wrong language, but another one with its own alphabet
        ("Ὀδύσσεια", "en", "en"),  # old or new Greek
        ("रामचरितमानस", "en", "en"),  # Hindi, Marathi or Sanskrit
        ("Rāmcaritmānas", "hi", "hi"),  # Hindi in Latin letters is right
        ("A grammar of the Tamil language", "ta", "ta"),
        ("Tolstoy: Война и мир", "en", "en"),  # both alphabets
        ("1812", "en", "en"),
    ],
)
def test_the_letters_of_the_title(title: str, language: str, right: str) -> None:
    assert right_language(1_000_000_001, "scan", title, language) == right


def test_two_alphabets_are_not_one_language() -> None:
    assert language_of_letters("தமிழ் తెలుగు") is None
