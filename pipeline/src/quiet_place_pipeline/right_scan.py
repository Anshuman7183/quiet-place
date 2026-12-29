"""Does a scan show the book that we list?

Open Library sometimes ties a book to the scan of another one. "Yachtsman's omnibus"
opened a treatise on international law. The Internet Archive knows the title and the
writers of each scan, so both can be compared with ours.
"""

import csv
import re
from difflib import SequenceMatcher
from functools import cache, lru_cache
from pathlib import Path
from unicodedata import name as letter_name

from quiet_place_pipeline.clean import plain

# Words that say nothing about the book. Shorter ones don't count at all.
_LITTLE_WORDS = frozenset(
    ["with", "from", "that", "this", "their", "being", "into", "upon", "which", "other"]
    + ["containing", "including", "together", "avec", "dans", "pour", "nach", "nebst", "eine"]
    + ["einer", "sowie", "della", "delle", "degli", "dello", "para", "como"]
)
SAME_TITLE = 0.4
SAME_SPELLING = 0.6  # "Dīvān-i Ḥāfiẓ" can be "Dvn-i fi" at the Archive
SAME_NAME = 0.75  # Tolstoy and Tolstoi


def same_book(title: str, writers: str, scan_title: str, scan_writers: str) -> bool:
    """Whether the title or a writer is the same. One is enough, because a translation
    has another title, and a pen name is another name. Two alphabets can't be compared."""
    if _alphabets_differ(title, scan_title) or _alphabets_differ(writers, scan_writers):
        return True
    return same_title(title, scan_title) or same_writer(writers, f"{scan_writers}; {scan_title}")


def same_title(ours: str, theirs: str) -> bool:
    """The shorter title counts: one of the two often has a long subtitle."""
    a, b = _title_words(ours), _title_words(theirs)
    shorter = min(_letters(a), _letters(b))
    if shorter and _letters(a & b) >= SAME_TITLE * shorter:
        return True
    return _alike("".join(_words(ours)), "".join(_words(theirs)), SAME_SPELLING)


def same_writer(ours: str, theirs: str) -> bool:
    """Whether the surname of one writer is somewhere among the other names."""
    names, their_words = _surnames(ours), _words(theirs)
    return (
        not names.isdisjoint(their_words)
        or not _surnames(theirs).isdisjoint(_words(ours))
        or any(_alike(a, b, SAME_NAME) for a in names for b in their_words if len(a) > 3 < len(b))
    )


@lru_cache(maxsize=1000)
def _words(text: str) -> tuple[str, ...]:
    return tuple(re.findall(r"[^\W\d_]{2,}", plain(text)))


def _title_words(title: str) -> set[str]:
    """Only the start of each word, so that "poem" and "poems" are the same."""
    return {word[:5] for word in _words(title) if len(word) > 3 and word not in _LITTLE_WORDS}


def _letters(words: set[str]) -> int:
    return sum(map(len, words))


def _alike(a: str, b: str, share: float) -> bool:
    match = SequenceMatcher(None, a, b, autojunk=False)
    return match.real_quick_ratio() >= share <= match.quick_ratio() and match.ratio() >= share


def _surnames(names: str) -> set[str]:
    """The last word of "Leo Tolstoy", and the words before the comma of "Tolstoy, Leo"."""
    found: set[str] = set()
    for name in names.split(";"):
        before, comma, _ = name.partition(",")
        words = _words(re.sub(r"\(.*?\)", "", before))
        found.update(words if comma else words[-1:])
    return found


def _alphabets_differ(a: str, b: str) -> bool:
    return bool(a and b) and _is_latin(a) != _is_latin(b)


def _is_latin(text: str) -> bool:
    """The first letter decides: "學統: wu shi san juan" is a Chinese title."""
    first = next(filter(str.isalpha, text), "a")
    return letter_name(first, "").startswith("LATIN")


# ---------------------------------------------------------------- read by hand

READ_BY_HAND = Path(__file__).with_name("scans_read_by_hand.csv")


@cache
def read_by_hand() -> dict[tuple[int, str], bool]:
    """Where the rule is wrong. A line without a scan is about every scan of that work."""
    with READ_BY_HAND.open(encoding="utf-8", newline="") as file:
        return {
            (int(row["work"]), row["scan"]): row["same_book"] == "yes"
            for row in csv.DictReader(file)
        }


def is_right(
    work: int, title: str, writers: str, scan: str, scan_title: str, scan_writers: str
) -> bool:
    """What a person decided comes first, then the rule."""
    known = read_by_hand()
    decided = known.get((work, scan), known.get((work, "")))
    return same_book(title, writers, scan_title, scan_writers) if decided is None else decided
