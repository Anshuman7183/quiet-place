"""What people read by hand: books that may not be here, adult books and wrong languages.

The lists are small files next to this one. Every load uses them, so no job can bring back
what was corrected. "quiet-place-pipeline catalogue-corrections" brings a changed list to
the database without a new load.
"""

import csv
import re
import unicodedata
from collections.abc import Iterable
from functools import cache
from pathlib import Path
from typing import NamedTuple


def _rows(name: str) -> list[dict[str, str]]:
    with Path(__file__).with_name(name).open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


@cache
def removed_books() -> dict[int, tuple[str, str]]:
    """Title and writers of the erotic books about children, by id. They are never on the
    site. A book where we are not sure is here too."""
    return {int(row["id"]): (row["title"], row["writer"]) for row in _rows("removed_books.csv")}


# ---------------------------------------------------------------- adult books


@cache
def adult_books() -> frozenset[int]:
    """Books that are mainly erotic. Only a search for the title or the writer finds them."""
    return frozenset(int(row["id"]) for row in _rows("adult_books.csv"))


@cache
def _not_adult() -> frozenset[int]:
    """Famous literature and studies with a subject like those of the adult books."""
    return frozenset(int(row["id"]) for row in _rows("not_adult_books.csv"))


# "Erotic fiction, French", "Russian Erotic stories" and "Fiction, erotica, general". Not
# "Erotic poetry", which is mostly Ovid and Catullus, and no books about such books.
_ADULT_SUBJECT = re.compile(
    r"^(?:\w+ )?(?:erotic (?:stories|literature|fiction)|erotica|pornography)\b(?!.* -- (?:history"
    r" and criticism|bibliography|law and legislation))"
    r"|^fiction, erotica",
    re.IGNORECASE,
)
_ADULT_SHELF = "Erotic Fiction"


def is_adult(book_id: int, subjects: Iterable[str], shelves: Iterable[str] = ()) -> bool:
    """True for the books on the list, and for a new book that clearly belongs there."""
    if book_id in adult_books():
        return True
    if book_id in _not_adult():
        return False
    return _ADULT_SHELF in shelves or any(_ADULT_SUBJECT.match(subject) for subject in subjects)


# ---------------------------------------------------------------- languages


class Language(NamedTuple):
    """A wrong language in Open Library's record of one scan."""

    scan: str
    wrong: str
    right: str


@cache
def languages_read_by_hand() -> dict[int, Language]:
    """By the id of the book. If the book gets another scan, the line no longer counts."""
    return {
        int(row["id"]): Language(row["scan"], row["wrong"], row["right"])
        for row in _rows("languages_read_by_hand.csv")
    }


# Gutenberg writes "gla" for Scottish Gaelic. Our code for it is "gd".
OTHER_CODES = {"gla": "gd"}

# Languages that are printed in Latin letters only.
_LATIN = frozenset(
    ["en", "fr", "de", "es", "it", "la", "pt", "nl", "da", "sv", "no", "is", "fi", "et", "hu"]
    + ["pl", "cs", "sk", "sl", "hr", "lt", "lv", "ca", "gl", "eu", "br", "cy", "ga", "gd"]
)
# Alphabets of one language. The others, such as Greek, Hebrew, Arabic, Devanagari and
# Chinese, have several, so there a person must decide.
_ONE_LANGUAGE = {
    **{"HANGUL": "ko", "HIRAGANA": "ja", "KATAKANA": "ja", "THAI": "th", "GEORGIAN": "ka"},
    **{"ARMENIAN": "hy", "GUJARATI": "gu", "GURMUKHI": "pa", "TAMIL": "ta", "TELUGU": "te"},
    **{"KANNADA": "kn", "MALAYALAM": "ml"},
}
# Cyrillic letters that only one of these four languages has. A letter that none of them
# has, such as "қ", is from yet another language.
_ONLY_IN = {"ru": "ыэ", "uk": "їєґ", "sr": "ђћ", "be": "ў"}
_CYRILLIC = frozenset("абвгдеёжзийклмнопрстуфхцчшщъьюяіѣѳѵјљњџ" + "".join(_ONLY_IN.values()))


def language_of_letters(title: str) -> str | None:
    """The language, if the letters of the title belong to only one."""
    letters = {letter for letter in title.lower() if letter.isalpha()}
    # The name of "り" is "HIRAGANA LETTER RI".
    alphabets = {re.split("[ -]", unicodedata.name(letter, ""))[0] for letter in letters}
    found: set[str | None]
    if alphabets == {"CYRILLIC"}:
        if letters - _CYRILLIC:
            return None
        found = {language for language, only in _ONLY_IN.items() if letters & set(only)}
    else:
        # Japanese also uses Chinese letters.
        found = {_ONE_LANGUAGE.get(name) for name in alphabets - {"CJK"}}
    return found.pop() if len(found) == 1 else None


def right_language(book_id: int, scan: str, scan_title: str, language: str) -> str:
    """The language of a scan, corrected if the record is clearly wrong.

    "scan_title" is the title in the record of the scan. The title of the work does not
    help: "Братья Карамазовы" opens a French translation, and French is right.
    """
    by_hand = languages_read_by_hand().get(book_id)
    if by_hand and (by_hand.scan, by_hand.wrong) == (scan, language):
        return by_hand.right
    if language in _LATIN:
        return language_of_letters(scan_title) or language
    return language
