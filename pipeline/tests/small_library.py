"""Fills an empty test database for the browser tests: uv run python tests/small_library.py

The titles and years of the 24 books on the home page are real. Everything else, such as
all summaries and numbers, is invented and never leaves the test.
"""

import os
from dataclasses import replace

from quiet_place_pipeline import report
from quiet_place_pipeline.catalogue import FIRST_OPEN_LIBRARY_ID, Book, Catalogue, Credit, Person
from quiet_place_pipeline.genres import ADULT, BY_ID, GENRES
from quiet_place_pipeline.load import save

# id, title, writer, born, died, main genre
WALL: list[tuple[int, str, str, int, int, str]] = [
    (1342, "Pride and Prejudice", "Jane Austen", 1775, 1817, "romance"),
    (84, "Frankenstein", "Mary Shelley", 1797, 1851, "horror-and-gothic"),
    (2701, "Moby Dick; Or, The Whale", "Herman Melville", 1819, 1891, "adventure"),
    (11, "Alice's Adventures in Wonderland", "Lewis Carroll", 1832, 1898, "children"),
    (1661, "Sherlock Holmes", "Arthur Conan Doyle", 1859, 1930, "mystery-and-crime"),
    (1513, "Romeo and Juliet", "William Shakespeare", 1564, 1616, "drama"),
    (345, "Dracula", "Bram Stoker", 1847, 1912, "horror-and-gothic"),
    (7164, "Gitanjali", "Rabindranath Tagore", 1861, 1941, "poetry"),
    (2554, "Crime and Punishment", "Fyodor Dostoyevsky", 1821, 1881, "novels-and-stories"),
    (5200, "Metamorphosis", "Franz Kafka", 1883, 1924, "novels-and-stories"),
    (2680, "Meditations", "Marcus Aurelius", 121, 180, "philosophy"),
    (1184, "The Count of Monte Cristo", "Alexandre Dumas", 1802, 1870, "adventure"),
    (1952, "The Yellow Wallpaper", "Charlotte Perkins Gilman", 1860, 1935, "novels-and-stories"),
    (98, "A Tale of Two Cities", "Charles Dickens", 1812, 1870, "novels-and-stories"),
    (37106, "Little Women", "Louisa May Alcott", 1832, 1888, "children"),
    (1232, "The Prince", "Niccolò Machiavelli", 1469, 1527, "law-and-politics"),
    (36, "The War of the Worlds", "H. G. Wells", 1866, 1946, "science-fiction-and-fantasy"),
    (120, "Treasure Island", "Robert Louis Stevenson", 1850, 1894, "adventure"),
    (2591, "Grimms' Fairy Tales", "Jacob Grimm", 1785, 1863, "myths-and-folk-tales"),
    (16328, "Beowulf", "J. Lesslie Hall", 1856, 1928, "poetry"),
    (2641, "A Room with a View", "E. M. Forster", 1879, 1970, "romance"),
    (205, "Walden", "Henry David Thoreau", 1817, 1862, "essays-and-magazines"),
    (408, "The Souls of Black Folk", "W. E. B. Du Bois", 1868, 1963, "history"),
    (35, "The Time Machine", "H. G. Wells", 1866, 1946, "science-fiction-and-fantasy"),
]
FILLERS = 90  # enough for a second page


def gutenberg() -> Catalogue:
    people: dict[str, Person] = {}
    books: list[Book] = []
    for place, (book_id, title, name, born, died, genre) in enumerate(WALL):
        writer = people.setdefault(name, Person(len(people) + 1, name, None, born, died))
        books.append(
            Book(
                id=book_id,
                title=title,
                language="en",
                popularity=10_000 - place,
                genres=(BY_ID[genre], BY_ID["classics"]),
                credits=(Credit(writer.id, "author", born, died),),
                writers=name,
                summary=f'"{title}" is a book. This summary was invented for a test.',
                summary_source="gutenberg_automatic",
                writer_year=min(born + 40, died),
                author_key=name,
                is_famous=True,
                host_status="eligible" if died + 60 < 2026 else "link_only",
                rights="Public domain in the USA.",
                host_reason="Invented for a test.",
                release_date="2000-01-01",
                reading_ease=65.0,
            )
        )
    # A second edition of Frankenstein, with a subtitle.
    books.append(
        replace(
            books[1],
            id=41_445,
            title="Frankenstein; Or, The Modern Prometheus",
            popularity=600,
            is_famous=False,
        )
    )
    genres = [genre for genre in GENRES if genre is not ADULT]
    for number in range(1, FILLERS + 1):
        genre = genres[number % len(genres)]
        name = f"Writer {number}"
        # The years of the first one are uncertain, as if a catalogue had "1800?".
        writer = Person(1000 + number, name, None, 1800, 1870, years_are_guess=number == 1)
        people[name] = writer
        books.append(
            Book(
                id=90_000 + number,
                title=f"Invented book {number}",
                language=("en", "fr", "de")[number % 3],
                popularity=500 - number,
                genres=(genre,),
                credits=(Credit(writer.id, "author", 1800, 1870),),
                writers=writer.name,
                subjects=("Ships", "Test books"),
                writer_year=1840,
                author_key=writer.name,
                rights="Public domain in the USA.",
                host_reason="Invented for a test.",
                release_date="2000-01-01",
                reading_ease=float(number),
            )
        )
    # A very popular one, so that a mistake would show it on the first page.
    books.append(
        replace(
            books[0],
            id=91_000,
            title="An invented book for adults",
            genres=(ADULT,),
            is_adult=True,
            is_famous=False,
        )
    )
    return Catalogue(books, list(people.values()))


def open_library() -> Catalogue:
    first = FIRST_OPEN_LIBRARY_ID
    genres = ("india-and-asia", "comics-and-cartoons", "rare-and-early-books")
    names = ("हिन्दी की किताब", "Invented comic", "Invented old print")
    return Catalogue(
        [
            Book(
                id=first + number,
                title=f"{names[number % 3]} {number}",
                language="hi" if number % 3 == 0 else "en",
                popularity=3,
                genres=(BY_ID[genres[number % 3]],),
                credits=(),
                writers="",
                summary="An invented description." if number % 2 else None,
                summary_source="open_library" if number % 2 else None,
                subjects=() if number % 2 else ("Pictures",),
                scan_id=f"invented-scan-{number}",
                print_year=1700 + number,
            )
            for number in range(1, 13)
        ],
        [],
        first_id=first,
    )


if __name__ == "__main__":
    for part in (gutenberg(), open_library()):
        save(os.environ["TEST_DB_URL"], part, report.count(part))
