"""Makes the file with the vectors, in GitHub Actions: python -m app.make_vectors

Reads books.csv (see books.sql) and writes vectors.npz, with the same code and the same
model as the service.
"""

import csv
from pathlib import Path

from app.meaning import Library, Model

SUMMARY_LETTERS = 900


def text_of(book: dict[str, str]) -> str:
    return f"{book['title']}. {book['writers']}. {book['summary'][:SUMMARY_LETTERS]}"


def read_books(file: Path) -> list[dict[str, str]]:
    with file.open(encoding="utf8", newline="") as lines:
        return list(csv.DictReader(lines))


def main() -> None:
    books = read_books(Path("books.csv"))
    vectors = Model(Path("model")).vectors([text_of(book) for book in books])
    Library.build([int(book["id"]) for book in books], vectors).save(
        Path("vectors.npz")
    )
    megabytes = Path("vectors.npz").stat().st_size / 1e6
    print(f"{len(books)} books, {megabytes:.1f} MB")


if __name__ == "__main__":
    main()
