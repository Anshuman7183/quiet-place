"""Counts what is in the catalogue, for the log and for the website."""

import random
from collections import Counter
from typing import Any

from quiet_place_pipeline.catalogue import Book, Catalogue
from quiet_place_pipeline.genres import GENRES, OTHER

SAMPLE_SEED = 2026  # fixed, so every run shows the same books


def count(catalogue: Catalogue) -> dict[str, Any]:
    books = catalogue.books
    return {
        "books": len(books),
        "people": len(catalogue.people),
        "genres": dict(Counter(g.id for b in books for g in b.genres).most_common()),
        "main_genres": dict(Counter(b.genres[0].id for b in books).most_common()),
        "languages": dict(Counter(b.language for b in books).most_common()),
        "host_status": dict(Counter(b.host_status for b in books).most_common()),
        "link_only_reasons": dict(
            Counter(
                b.host_reason or "It is a scan at the Internet Archive"
                for b in books
                if b.host_status == "link_only"
            ).most_common()
        ),
        "summaries": dict(Counter(b.summary_source or "none" for b in books).most_common()),
    }


def compare_with_csv(books: list[Book], csv_rows: list[dict[str, str]]) -> str:
    ours = {book.id for book in books}
    theirs = {int(row["Text#"]) for row in csv_rows if row["Type"] == "Text"}
    return (
        f"Text books: {len(ours)} in the RDF file, {len(theirs)} in the CSV file\n"
        f"Only in the RDF file: {sorted(ours - theirs)}\n"
        f"Only in the CSV file: {sorted(theirs - ours)}"
    )


def as_text(catalogue: Catalogue, samples: int = 10) -> str:
    counts = count(catalogue)
    total = max(counts["books"], 1)
    lines = [f"{counts['books']} books, {counts['people']} people", "", "Host status"]
    lines += [f"  {n:>6}  {status}" for status, n in counts["host_status"].items()]
    lines += ["", "Why a book is link only"]
    lines += [f"  {n:>6}  {reason}" for reason, n in counts["link_only_reasons"].items()]
    lines += ["", "Languages"]
    lines += [f"  {n:>6}  {language}" for language, n in counts["languages"].items() if n >= 100]
    centuries = Counter(b.print_year // 100 * 100 for b in catalogue.books if b.print_year)
    lines += ["", "Printed in the hundred years from"] if centuries else []
    lines += [f"  {n:>6}  {century}" for century, n in sorted(centuries.items())]
    lines += ["", "Summaries"]
    lines += [f"  {n:>6}  {source}" for source, n in counts["summaries"].items()]

    lines += ["", "Genres: books with it as main genre, share, books with it at all"]
    for genre in (*GENRES, OTHER):
        main, every = counts["main_genres"].get(genre.id, 0), counts["genres"].get(genre.id, 0)
        lines.append(f"  {main:>6} {main / total:>6.1%} {every:>6}  {genre.name}")

    chooser = random.Random(SAMPLE_SEED)  # noqa: S311  # a sample, not a secret
    for genre in (*GENRES, OTHER):
        in_genre = [book for book in catalogue.books if book.genres[0] is genre]
        lines += ["", f"{genre.name}: {samples} random books"]
        for book in chooser.sample(in_genre, min(samples, len(in_genre))):
            lines.append(f"  {book.id:>6}  [{book.language}] {book.title[:90]}")
    return "\n".join(lines)
