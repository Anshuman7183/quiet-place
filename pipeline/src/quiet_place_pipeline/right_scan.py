"""Does a scan show the book that we list?

Open Library sometimes ties a book to the scan of another one. "Yachtsman's omnibus"
opened a treatise on international law. The Internet Archive knows the title and the
writers of each scan, so both can be compared with ours.

The Archive's title can be wrong too. The id of the scan is a second witness, because
it is made from the title and the writer. If the two name different books, nobody knows
what the scan shows until a person reads its first pages.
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


# frausorge00sudegoog: "Frau Sorge", volume 00, Sudermann, scanned by Google
_ID = re.compile(r"([a-z]{6,}?)(?:\d{4}|\d{2})([a-z]{2,4})")
_NO_WRITER = frozenset(["unse", "unkn", "goog"])
SAME_LETTERS = 0.4


def id_names_another_book(scan: str, scan_title: str, scan_writers: str) -> bool:
    """Whether the id fits neither the title nor a writer. Many ids are only a number."""
    match = _ID.match(scan)
    if not match or not scan_title or not _is_latin(scan_title):
        return False
    letters, writer = match.groups()
    words = set(_words(f"{scan_title} {scan_writers}"))
    if writer not in _NO_WRITER and any(word[:3] == writer[:3] for word in words):
        return False
    if sum(_part_in_id(word, letters) for word in words) >= SAME_LETTERS * len(letters):
        return False
    # Some ids lost letters: ipanrbcun00cunnrich is "The Ipané", by R. B. Cunninghame.
    return not _alike(letters, "".join(_words(scan_title))[: len(letters)], SAME_SPELLING)


def _part_in_id(word: str, letters: str) -> int:
    """How many letters of the word are in the id. Its last word is often cut off."""
    return next((n for n in range(len(word), 3, -1) if word[:n] in letters), 0)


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
    if decided is not None:
        return decided
    return same_book(title, writers, scan_title, scan_writers) and not id_names_another_book(
        scan, scan_title, scan_writers
    )
