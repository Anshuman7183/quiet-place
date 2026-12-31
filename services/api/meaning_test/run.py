"""How often is the right book among the first ones? python -m meaning_test.run

Needs books.csv, vectors.npz and keyword.json, which the workflow "Meaning" makes.
Writes results.json.
"""

import json
import re
import resource
import statistics
import time
from pathlib import Path

from app.make_vectors import read_books
from app.meaning import Library, Model
from meaning_test.descriptions import DESCRIPTIONS

NOT_FOUND = 999


def place_of(right: set[int], found: list[int]) -> int:
    return next((at for at, book in enumerate(found, 1) if book in right), NOT_FOUND)


def main() -> None:
    books = read_books(Path("books.csv"))
    model = Model(Path("model"))
    library = Library.read(Path("vectors.npz").read_bytes())
    keyword: list[list[int]] = json.loads(Path("keyword.json").read_text())
    results: list[dict[str, str | int]] = []
    times: list[float] = []
    for (words, writer, title), by_words in zip(DESCRIPTIONS, keyword, strict=True):
        right = {
            int(book["id"])
            for book in books
            if re.search(title, book["title"].lower())
            and writer in book["writers"].lower()
        }
        start = time.perf_counter()
        by_meaning = library.closest(model.vectors([words])[0])
        times.append(time.perf_counter() - start)
        # The page shows the books with these words first, and the others below.
        both = by_words + [book for book in by_meaning if book not in by_words]
        results.append(
            {
                "description": words,
                "right_books": len(right),
                "keywords": place_of(right, by_words),
                "meaning": place_of(right, by_meaning),
                "both": place_of(right, both),
            }
        )
    totals = {
        way: sum(int(row[way]) <= 10 for row in results)
        for way in ("keywords", "meaning", "both")
    }
    summary = {
        "books": len(books),
        "right book in the first 10": totals,
        "ms for one question": round(statistics.median(times) * 1000, 1),
        "MB of memory": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024,
        "place 999": "not among the first 40",
    }
    print(json.dumps(summary, indent=2))
    file = Path("meaning_test/results.json")
    file.write_text(
        json.dumps({**summary, "descriptions": results}, indent=2, ensure_ascii=False)
        + "\n",
        encoding="utf8",
    )


if __name__ == "__main__":
    main()
