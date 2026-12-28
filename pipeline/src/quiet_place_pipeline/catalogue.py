"""Turns Gutenberg's raw records into the rows Quiet Place stores."""

from collections.abc import Iterable
from dataclasses import dataclass

from quiet_place_pipeline import clean
from quiet_place_pipeline.genres import genres_of
from quiet_place_pipeline.gutenberg import RawBook
from quiet_place_pipeline.rights import MAIN_ROLES, decide

# Gutenberg's role codes, in our words. Compilers and adapters shaped the words,
# so they are editors and authors. The people under "other" made the pictures
# or printed the book: illustrators, artists, engravers, photographers,
# publishers and printers.
ROLES = {
    **dict.fromkeys(["creator", "adp"], "author"),
    "trl": "translator",
    **dict.fromkeys(["edt", "com"], "editor"),
    **dict.fromkeys(["ill", "art", "egr", "pht", "pbl", "prt"], "other"),
}
# Everyone else, for example the writer of an introduction. A code we don't know
# lands here too, so it counts for copyright instead of slipping through.
ANY_OTHER_ROLE = "contributor"

# Gutenberg's entries for Unknown, Various and Anonymous. They are not people.
NOT_A_NAME = {49, 116, 216}


@dataclass(frozen=True)
class Person:
    id: int
    name: str
    original_name: str
    birth_year: int | None
    death_year: int | None


@dataclass(frozen=True)
class Credit:
    """A person's part in one book."""

    person_id: int
    role: str
    birth_year: int | None
    death_year: int | None

    @property
    def is_named(self) -> bool:
        return self.person_id not in NOT_A_NAME


@dataclass(frozen=True)
class Book:
    id: int
    title: str
    original_title: str | None
    language: str
    release_date: str | None
    rights: str
    summary: str | None
    summary_source: str | None
    reading_ease: float | None
    popularity: int
    genres: tuple[str, ...]  # the first one is the main genre
    host_status: str
    host_reason: str
    search_text: str
    search_subjects: str
    credits: tuple[Credit, ...]


@dataclass(frozen=True)
class Catalogue:
    books: list[Book]
    people: list[Person]


def build(
    records: Iterable[RawBook], csv_rows: Iterable[dict[str, str]], current_year: int
) -> Catalogue:
    # A few records are empty placeholders without a title.
    texts = [record for record in records if record.type == "Text" and record.title.strip()]
    death_years = clean.certain_death_years(texts, csv_rows)

    people = {
        person.id: Person(
            id=person.id,
            name=clean.display_name(person.name),
            original_name=person.name,
            birth_year=person.birth_year,
            death_year=death_years.get(person.id),
        )
        for record in texts
        for person in record.people
    }
    books = [_book(record, people, current_year) for record in texts]
    return Catalogue(books, list(people.values()))


def _book(record: RawBook, people: dict[int, Person], current_year: int) -> Book:
    credits = tuple(
        dict.fromkeys(  # a person can be listed twice in the same role
            Credit(
                p.id,
                ROLES.get(p.role, ANY_OTHER_ROLE),
                people[p.id].birth_year,
                people[p.id].death_year,
            )
            for p in record.people
        )
    )
    decision = decide(record.rights, credits, current_year)
    title = clean.clean_title(record.title)
    summary, summary_source = clean.clean_summary(record.summary)
    names = [people[c.person_id].name for c in credits if c.role in MAIN_ROLES]
    genres = genres_of(
        record.subjects, book_classes=record.library_classes, shelves=record.bookshelves
    )
    return Book(
        id=record.id,
        title=title,
        original_title=record.title if record.title != title else None,
        language=record.languages[0] if record.languages else "und",
        release_date=record.release_date,
        rights=record.rights,
        summary=summary,
        summary_source=summary_source,
        reading_ease=clean.reading_ease_score(record.reading_ease),
        popularity=record.downloads,
        genres=tuple(genre.id for genre in genres),
        host_status=decision.status,
        host_reason=decision.reason,
        search_text=clean.for_search(" ".join([title, *names])),
        search_subjects=clean.for_search(
            " ".join([*record.subjects, *(f"{g.name} {g.also_called}" for g in genres)])
        ),
        credits=credits,
    )
