"""The rows Quiet Place stores, and how Gutenberg's raw records become them."""

from collections.abc import Iterable
from dataclasses import dataclass, replace
from importlib.resources import files

from quiet_place_pipeline import clean
from quiet_place_pipeline.corrections import OTHER_CODES, is_adult, removed_books
from quiet_place_pipeline.genres import ADULT, Genre, genres_of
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
    original_name: str | None  # only if it is written differently
    birth_year: int | None
    death_year: int | None
    years_are_guess: bool = False  # such as "1661?" or "ca. 1850"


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


@dataclass(frozen=True, kw_only=True)
class Book:
    id: int
    title: str
    language: str
    popularity: int  # readers in the last 30 days
    genres: tuple[Genre, ...]  # the first one is the main genre
    credits: tuple[Credit, ...]
    writers: str  # their names, for searching
    subjects: tuple[str, ...] = ()
    summary: str | None = None
    summary_source: str | None = None
    writer_year: int | None = None
    author_key: str = ""  # for sorting: "austen, jane"
    is_famous: bool = False
    is_adult: bool = False  # its only genre is Adult
    host_status: str = "link_only"
    # Only Gutenberg's books have these.
    original_title: str | None = None
    release_date: str | None = None
    rights: str | None = None
    host_reason: str | None = None
    reading_ease: float | None = None
    # Only Open Library's books have these.
    scan_id: str | None = None
    print_year: int | None = None


# A book's id says where it comes from. Gutenberg's numbers stay as they are, and
# Open Library's work OL45804W becomes 1000045804. The same goes for people.
FIRST_OPEN_LIBRARY_ID = 1_000_000_000


@dataclass(frozen=True)
class Catalogue:
    """All books of one source."""

    books: list[Book]
    people: list[Person]
    first_id: int = 0  # or FIRST_OPEN_LIBRARY_ID

    @property
    def ids(self) -> tuple[int, int]:
        """The first and the last id this source may use."""
        return self.first_id, self.first_id + FIRST_OPEN_LIBRARY_ID - 1


def writer_year(credits: Iterable[Credit]) -> int | None:
    """The middle of the first writer's working life, to sort books by period.

    It is the year they were 40, or the year they died if they were younger. If
    only the year of death is known, it is 20 years before that.
    """
    by_role = sorted(
        (c for c in credits if c.role in MAIN_ROLES), key=lambda c: MAIN_ROLES.index(c.role)
    )
    for credit in by_role[:1]:
        if credit.birth_year is not None:
            at_40 = credit.birth_year + 40
            return at_40 if credit.death_year is None else min(at_40, credit.death_year)
        if credit.death_year is not None:
            return credit.death_year - 20
    return None


def build(
    records: Iterable[RawBook], csv_rows: Iterable[dict[str, str]], current_year: int
) -> Catalogue:
    # A few records are empty placeholders without a title.
    texts = [
        record
        for record in records
        if record.type == "Text" and record.title.strip() and record.id not in removed_books()
    ]
    certain = clean.certain_years(texts, csv_rows)

    people = {
        person.id: Person(
            id=person.id,
            name=clean.display_name(person.name),
            original_name=person.name if clean.display_name(person.name) != person.name else None,
            birth_year=person.birth_year,
            death_year=person.death_year,
            years_are_guess=(person.birth_year is not None and person.id not in certain.births)
            or (person.death_year is not None and person.id not in certain.deaths),
        )
        for record in texts
        for person in record.people
    }
    famous = famous_ids()
    # A count made by robots says nothing about readers, so it counts as none.
    robots = clean.downloaded_by_robots({record.id: record.downloads for record in texts})
    texts = [replace(r, downloads=0) if r.id in robots else r for r in texts]
    books = [_book(record, people, certain.deaths, famous, current_year) for record in texts]
    return Catalogue(books, list(people.values()))


def famous_ids() -> frozenset[int]:
    """The Famous Books collection: a list we have checked by hand."""
    text = (files("quiet_place_pipeline") / "famous_books.txt").read_text(encoding="utf-8")
    return frozenset(int(line.split()[0]) for line in text.splitlines() if line[:1].isdigit())


def _book(
    record: RawBook,
    people: dict[int, Person],
    certain_deaths: dict[int, int],
    famous: frozenset[int],
    current_year: int,
) -> Book:
    credits = tuple(
        dict.fromkeys(  # a person can be listed twice in the same role
            Credit(
                p.id,
                ROLES.get(p.role, ANY_OTHER_ROLE),
                people[p.id].birth_year,
                certain_deaths.get(p.id),  # a guess is not enough for copyright
            )
            for p in record.people
        )
    )
    decision = decide(record.rights, credits, current_year)
    title = clean.clean_title(record.title)
    summary, summary_source = clean.clean_summary(record.summary)
    language = record.languages[0] if record.languages else "und"
    language = OTHER_CODES.get(language, language)
    genres = genres_of(
        record.subjects,
        book_classes=record.library_classes,
        shelves=record.bookshelves,
        language=language,
    )
    adult = is_adult(record.id, record.subjects, record.bookshelves)
    first = min(credits, key=lambda c: (*MAIN_ROLES, c.role).index(c.role), default=None)
    return Book(
        id=record.id,
        title=title,
        original_title=record.title if record.title != title else None,
        language=language,
        release_date=record.release_date,
        rights=record.rights,
        summary=summary,
        summary_source=summary_source,
        subjects=tuple(record.subjects),
        reading_ease=clean.reading_ease_score(record.reading_ease),
        popularity=record.downloads,
        genres=(ADULT,) if adult else tuple(genres),
        host_status=decision.status,
        host_reason=decision.reason,
        writers=" ".join(people[c.person_id].name for c in credits if c.role in MAIN_ROLES),
        writer_year=writer_year(credits),
        author_key=next((p.name for p in record.people if first and p.id == first.person_id), ""),
        is_famous=record.id in famous,
        is_adult=adult,
        credits=credits,
    )
