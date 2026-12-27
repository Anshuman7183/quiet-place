"""Reads Project Gutenberg's own catalogue files."""

import csv
import tarfile
import xml.etree.ElementTree as ET
from collections.abc import Iterator
from dataclasses import dataclass, field
from pathlib import Path

DCTERMS = "{http://purl.org/dc/terms/}"
PGTERMS = "{http://www.gutenberg.org/2009/pgterms/}"
MARCREL = "{http://id.loc.gov/vocabulary/relators/}"
RDF = "{http://www.w3.org/1999/02/22-rdf-syntax-ns#}"
DCAM = "{http://purl.org/dc/dcam/}"


@dataclass
class RawPerson:
    id: int
    name: str
    role: str  # "creator" or a three-letter library code such as "trl"
    birth_year: int | None
    death_year: int | None


@dataclass
class RawBook:
    """One record exactly as Gutenberg wrote it. Cleaning happens later."""

    id: int
    type: str
    title: str
    release_date: str | None
    rights: str
    downloads: int
    languages: list[str]
    people: list[RawPerson] = field(default_factory=list[RawPerson])
    subjects: list[str] = field(default_factory=list[str])
    library_classes: list[str] = field(default_factory=list[str])
    bookshelves: list[str] = field(default_factory=list[str])
    summary: str | None = None
    reading_ease: str | None = None


def parse_record(xml: bytes) -> RawBook | None:
    """Turn one RDF file into a RawBook. Returns None if it holds no book."""
    book = ET.fromstring(xml).find(f"{PGTERMS}ebook")  # noqa: S314  # Gutenberg's own file
    if book is None:
        return None

    def text(tag: str) -> str | None:
        return book.findtext(tag)

    def values(tag: str) -> list[tuple[str, str]]:
        """Each value with the name of the list it belongs to, such as LCSH."""
        found: list[tuple[str, str]] = []
        for description in book.iterfind(f"{tag}/{RDF}Description"):
            member = description.find(f"{DCAM}memberOf")
            kind = "" if member is None else member.get(f"{RDF}resource", "").rsplit("/", 1)[-1]
            found.append((kind, description.findtext(f"{RDF}value", "").strip()))
        return found

    subjects = values(f"{DCTERMS}subject")
    types = values(f"{DCTERMS}type")
    return RawBook(
        id=int(book.get(f"{RDF}about", "").rsplit("/", 1)[-1]),
        type=types[0][1] if types else "",
        title=text(f"{DCTERMS}title") or "",
        release_date=text(f"{DCTERMS}issued"),
        rights=text(f"{DCTERMS}rights") or "",
        downloads=int(text(f"{PGTERMS}downloads") or 0),
        languages=[value for _, value in values(f"{DCTERMS}language")],
        people=list(_people(book)),
        subjects=[value for kind, value in subjects if kind == "LCSH"],
        library_classes=[value for kind, value in subjects if kind == "LCC"],
        bookshelves=[value for _, value in values(f"{PGTERMS}bookshelf")],
        summary=text(f"{PGTERMS}marc520"),
        reading_ease=text(f"{PGTERMS}marc908"),
    )


def _people(book: ET.Element) -> Iterator[RawPerson]:
    for element in book:
        if element.tag == f"{DCTERMS}creator":
            role = "creator"
        elif element.tag.startswith(MARCREL):
            role = element.tag.removeprefix(MARCREL)
        else:
            continue
        agent = element.find(f"{PGTERMS}agent")
        if agent is None:
            continue
        birth = agent.findtext(f"{PGTERMS}birthdate")
        death = agent.findtext(f"{PGTERMS}deathdate")
        yield RawPerson(
            id=int(agent.get(f"{RDF}about", "").rsplit("/", 1)[-1]),
            name=agent.findtext(f"{PGTERMS}name", ""),
            role=role,
            birth_year=int(birth) if birth else None,
            death_year=int(death) if death else None,
        )


def read_records(archive: Path) -> Iterator[RawBook]:
    """Read the complete RDF archive without unpacking it to disk."""
    with tarfile.open(archive, "r|bz2") as tar:
        for member in tar:
            file = tar.extractfile(member) if member.name.endswith(".rdf") else None
            if file is None:
                continue
            record = parse_record(file.read())
            if record is not None:
                yield record


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))
