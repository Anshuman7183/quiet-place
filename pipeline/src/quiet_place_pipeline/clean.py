"""Tidies names, titles, years and summaries for display and search."""

import re
import unicodedata
from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from statistics import median

from quiet_place_pipeline.gutenberg import RawBook

# ---------------------------------------------------------------- names

_IN_BRACKETS = re.compile(r"\s*\([^)]*\)")
_ACTIVE = re.compile(r",? \b(?:active|approximately)\b.*$")
# "da Vinci" and "the Younger" follow the name instead of going in front.
_FOLLOWS = re.compile(r"^(?:of|the|de|da|di|von|van|à|a|ha-\w+|d'\w+)\b.*\S")
_RULERS = re.compile(
    r"^(?:King|Queen|Emperor|Empress|Pope|Prince|Princess|Duke|Earl|Abbot|Bishop|Patriarch)\b"
)
_BEFORE = re.compile(
    r"^(?:Sir|Dame|Lady|Lord|Mrs\.|Miss|Mme\.|Dr\.|Rev\.|Hon\.|Saint|Captain|Major|Lieutenant"
    r"|Colonel|General|abbé|Brother|Sister|Father)$"
)
_AFTER = re.compile(r"^(?:Jr\.|Sr\.|I{1,3}|IV|père|fils|pseud\.)$")
_ENDS_WITH_PARTICLE = re.compile(r"(?:\b(?:of|de|du|von|van|des|della|di)|[dl]')$")


def _join(first: str, last: str) -> str:
    return first + last if first.endswith("'") else f"{first} {last}"


def display_name(name: str) -> str:
    """ "Carroll, Lewis" becomes "Lewis Carroll". Anything unusual stays as it is."""
    plain = _ACTIVE.sub("", _IN_BRACKETS.sub("", name)).strip(" ,") or name
    surname, *rest = [part.strip() for part in plain.split(", ")]
    if not rest:
        return plain

    given, *extras = rest
    if _RULERS.match(given):
        return plain  # Victoria, Queen of Great Britain
    if _BEFORE.match(given):  # Patrick, Saint / Bede, Mrs.
        result = f"{given} {surname}"
    elif _FOLLOWS.match(given):  # Leonardo, da Vinci
        result = f"{surname} {given}"
    elif given.endswith(f" {surname}"):  # Tennyson, Alfred Tennyson, Baron
        result = given
    elif extras and _ENDS_WITH_PARTICLE.search(extras[0]):
        return f"{given}, {_join(extras[0], surname)}"  # Arthur Wellesley, Duke of Wellington
    else:
        result = _join(given, surname)

    for extra in extras:
        if _BEFORE.match(extra):
            result = f"{extra} {result}"
        elif _AFTER.match(extra):
            result = f"{result}, {extra}" if extra[0] in "JSp" else f"{result} {extra}"
        # Other titles, such as "Baron", stay only in the original name.
    return result


# ---------------------------------------------------------------- titles


def clean_title(title: str) -> str:
    """Join a title and its subtitle, and drop library codes such as "$b"."""
    text = re.sub(r"\s*:\s*\$[a-z]\s*", ": ", title)
    lines = [" ".join(line.split()) for line in re.split(r"[\r\n]+", text)]
    result = ""
    for line in filter(None, lines):
        if not result:
            result = line
        elif ": " in result or result[-1] in ".,:;!?—-":
            result = f"{result} {line}"
        else:
            result = f"{result}: {line}"
    return result


# ---------------------------------------------------------------- years

_CSV_PERSON = re.compile(
    r"^(?P<name>.*?)"
    r"(?:, (?P<birth>\d+\??(?: BCE)?)?-(?P<death>\d+\??(?: BCE)?)?)?"
    r"(?: \[[^\]]+\])?$"
)


@dataclass(frozen=True)
class CertainYears:
    """The years that both catalogue files agree on, by person number."""

    births: dict[int, int]
    deaths: dict[int, int]


def certain_years(books: Iterable[RawBook], csv_rows: Iterable[dict[str, str]]) -> CertainYears:
    """The RDF file writes "1931?" as a plain 1930 or 1931, so on its own it makes
    a guess look like a fact. The CSV file keeps the question mark. A year
    counts only if the CSV shows the same year without one.
    """
    in_csv = {
        int(row["Text#"]): [
            match for entry in row["Authors"].split("; ") if (match := _CSV_PERSON.match(entry))
        ]
        for row in csv_rows
    }
    certain = CertainYears({}, {})
    for book in books:
        for person in book.people:
            entries = [m for m in in_csv.get(book.id, []) if m["name"] == person.name]
            for part, year, found in (
                ("birth", person.birth_year, certain.births),
                ("death", person.death_year, certain.deaths),
            ):
                if year is not None and any(_is_year(entry[part], year) for entry in entries):
                    found[person.id] = year
    return certain


def _is_year(text: str | None, year: int) -> bool:
    """Whether the CSV says the same year, and says it without a question mark."""
    if not text or "?" in text:
        return False
    if text.endswith("BCE"):  # the two files count these years one apart
        return abs(-int(text.split()[0]) - year) <= 1
    return int(text) == year


# ---------------------------------------------------------------- downloads

SIDE = 5
MANY_DOWNLOADS = 5_000


def downloaded_by_robots(downloads: Mapping[int, int]) -> set[int]:
    """Books whose download count comes from a program that fetched them one by one.

    In December 2026 the books 78004 to 78127 had about 24,400 downloads each,
    and the books on both sides about 300. Readers don't do that. So a book is on
    this list if it has many downloads and at least 4 of the 5 books before it, or
    after it, have nearly the same number of downloads as each other.
    """
    numbers = sorted(downloads)
    counts = [downloads[number] for number in numbers]
    found: set[int] = set()
    for place, number in enumerate(numbers):
        if counts[place] < MANY_DOWNLOADS:
            continue
        for side in (counts[max(0, place - SIDE) : place], counts[place + 1 : place + 1 + SIDE]):
            middle = median(side) if len(side) == SIDE else 0
            alike = sum(abs(count - middle) <= middle * 0.1 for count in side)
            if middle >= MANY_DOWNLOADS and alike >= SIDE - 1:
                found.add(number)
    return found


# ---------------------------------------------------------------- the rest

_AUTOMATIC = "(This is an automatically generated summary.)"


def clean_summary(summary: str | None) -> tuple[str | None, str | None]:
    """The summary and its source, "gutenberg_automatic" or "gutenberg"."""
    if not summary or not summary.strip():
        return None, None
    if _AUTOMATIC in summary:
        return summary.replace(_AUTOMATIC, "").strip(), "gutenberg_automatic"
    return summary.strip(), "gutenberg"


def reading_ease_score(text: str | None) -> float | None:
    match = re.search(r"score: (-?\d+(?:\.\d+)?)", text or "")
    return float(match[1]) if match else None


_SIGNS_AND_ARTICLE = re.compile(r"^\W*(?:(?:the|an?)\b\W*)?")


def plain(text: str) -> str:
    """Small letters without accents."""
    letters = unicodedata.normalize("NFKD", text)
    return "".join(c for c in letters if not unicodedata.combining(c)).lower()


def sort_key(text: str, length: int) -> str:
    """The first letters, for sorting by ABC: "The Iliad" is under "iliad"."""
    small = plain(text)
    return (_SIGNS_AND_ARTICLE.sub("", small) or small)[:length]
