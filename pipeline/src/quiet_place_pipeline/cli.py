"""The command line.

quiet-place-pipeline catalogue [--dry-run] [--limit N]    Project Gutenberg, every week

By hand, a few times a year:
quiet-place-pipeline open-library-dump      1. download the part of the dump that we need
quiet-place-pipeline open-library-scans     2. download the list of open scans
quiet-place-pipeline open-library --size N  3. choose the best N books and load them
quiet-place-pipeline check-links --count N  4. open N random links as a visitor
quiet-place-pipeline open-library-summaries    only after a change in summaries.py: take
                                               summaries away without loading the books again
quiet-place-pipeline catalogue-corrections     only after a change in the lists of corrections.py:
                                               bring them to the books of both sources
quiet-place-pipeline adult-genre               after that, if adult_books.csv changed: bring
                                               the genre "Adult" to these books and no others
quiet-place-pipeline open-library-new-rules    only after a change in the rules for genres or
                                               uncertain years: bring it to these books
quiet-place-pipeline open-library-repair       only after a change in the rules for scans or
                                               years: change or remove just the wrong books
"""

import argparse
import csv
import os
import sys
from collections import Counter
from collections.abc import Iterable
from datetime import UTC, datetime
from itertools import islice
from pathlib import Path

import duckdb

from quiet_place_pipeline import open_library, open_library_books, report
from quiet_place_pipeline.catalogue import FIRST_OPEN_LIBRARY_ID, Catalogue, build
from quiet_place_pipeline.corrections import adult_books, languages_read_by_hand, removed_books
from quiet_place_pipeline.download import CSV_NAME, RDF_NAME, download
from quiet_place_pipeline.gutenberg import read_csv, read_records
from quiet_place_pipeline.load import (
    CatalogueShrankError,
    Change,
    DatabaseTooBigError,
    correct,
    gutenberg_titles,
    remove_summaries,
    repair,
    save,
    scan_ids,
    scans_we_open,
    sort_again,
    tidy,
)
from quiet_place_pipeline.open_library_books import Work
from quiet_place_pipeline.open_links import check_links
from quiet_place_pipeline.open_scans import save_open_scans

SCANS = "scans.csv"
ENOUGH_LINKS = 0.98


def main() -> None:
    parser = argparse.ArgumentParser(prog="quiet-place-pipeline")
    parser.set_defaults(data=Path("data"))
    commands = parser.add_subparsers(dest="command", required=True)
    catalogue = commands.add_parser("catalogue", help="build the catalogue and load it")
    catalogue.add_argument("--dry-run", action="store_true", help="do not touch the database")
    catalogue.add_argument("--limit", type=int, help="read only this many records")
    dump = commands.add_parser("open-library-dump")
    scans = commands.add_parser("open-library-scans")
    books = commands.add_parser("open-library")
    books.add_argument("--size", type=int, required=True, help="how many books at most")
    summaries = commands.add_parser("open-library-summaries")
    repairs = commands.add_parser("open-library-repair")
    rules = commands.add_parser("open-library-new-rules")
    adult = commands.add_parser("adult-genre")
    for command in (catalogue, dump, scans, books, summaries, repairs, rules, adult):
        command.add_argument("--data", type=Path, help="folder for the files")
    commands.add_parser("catalogue-corrections")
    links = commands.add_parser("check-links")
    links.add_argument("--count", type=int, default=300)
    options = parser.parse_args()

    last_year = open_library.last_free_year(datetime.now(UTC).year)
    match options.command:
        case "open-library-dump":
            open_library.extract(options.data, last_year)
        case "open-library-scans":
            save_open_scans(options.data / SCANS, last_year)
        case "open-library":
            sys.exit(run_open_library(options.data, options.size))
        case "open-library-summaries":
            works = open_library_books.candidates(open_files(options.data))
            books = list(open_library_books.without_summary(works))
            print(f"{remove_summaries(os.environ['PIPELINE_DB_URL'], books)} summaries removed")
        case "open-library-repair":
            run_repair(options.data)
        case "open-library-new-rules":
            run_new_rules(options.data, Path("new-rules.csv"))
        case "adult-genre":
            run_adult_genre(options.data, Path("new-rules.csv"))
        case "catalogue-corrections":
            run_corrections(Path("corrections.csv"))
        case "check-links":
            share = check_links(scan_ids(os.environ["PIPELINE_DB_URL"]), options.count)
            sys.exit(0 if share >= ENOUGH_LINKS else 1)
        case _:
            sys.exit(run(options.data, options.dry_run, options.limit))


def open_files(data: Path) -> duckdb.DuckDBPyConnection:
    return open_library_books.open_files(data, data / SCANS)


def choose(works: Iterable[Work], size: int, database_url: str) -> list[Work]:
    """The best works that we don't have from Gutenberg. Prints why others are left out."""
    ours = open_library_books.Shelf()
    for title, names in gutenberg_titles(database_url):
        ours.add(title, names)
    # Another edition of a book that may never be here is treated like one we have.
    for title, writers in removed_books().values():
        ours.add(title, writers.split("; "))
    reasons: Counter[str] = Counter()
    chosen = open_library_books.choose(works, ours, size, reasons)
    print("Left out")
    print("\n".join(f"  {count:>7}  {reason}" for reason, count in reasons.most_common()))
    return chosen


def run_repair(data: Path) -> None:
    """Take the next best scan for each book that opens a wrong one. A book without another
    good scan leaves the site, and so does one that came out after the limit."""
    database_url = os.environ["PIPELINE_DB_URL"]
    db = open_files(data)
    shown = {
        (book_id - FIRST_OPEN_LIBRARY_ID, scan)
        for book_id, scan in scans_we_open(database_url).items()
    }
    wrong = {work for work, _ in shown & open_library_books.wrong_scans(db)}
    later = {work for work, _ in shown} & open_library_books.came_out_later()
    print(f"{len(wrong)} books open a wrong scan, {len(later)} came out after the limit")

    works = [work for work in open_library_books.candidates(db) if work.number in wrong | later]
    changed = open_library_books.to_catalogue(choose(works, len(works), database_url))
    gone = {FIRST_OPEN_LIBRARY_ID + work for work in wrong | later} - {b.id for b in changed.books}
    repair(database_url, changed, gone)
    print(f"{len(changed.books)} books have another scan now, {len(gone)} left the site")


def run_corrections(report_file: Path) -> None:
    """Bring the lists to the database, and write every change to a file."""
    changes = correct(
        os.environ["PIPELINE_DB_URL"],
        removed_books().keys(),
        adult_books(),
        languages_read_by_hand(),
    )
    write_changes(changes, report_file)


def run_new_rules(data: Path, report_file: Path) -> None:
    """Work out the genres and years of the books we show again, and save what differs."""
    database_url = os.environ["PIPELINE_DB_URL"]
    changes = sort_again(database_url, open_library_again(data, database_url))
    tidy(database_url)
    write_changes(changes, report_file)


def run_adult_genre(data: Path, report_file: Path) -> None:
    """Give the books of adult_books.csv their genre, and touch no others."""
    database_url = os.environ["PIPELINE_DB_URL"]
    books = [*read_gutenberg(data).books, *open_library_again(data, database_url).books]
    for book in books:
        if book.is_adult and book.id not in adult_books():
            print(f"Only its subjects say that it is adult: {book.id} {book.title}")
    changes = sort_again(database_url, Catalogue([b for b in books if b.id in adult_books()], []))
    tidy(database_url)
    write_changes(changes, report_file)


def open_library_again(data: Path, database_url: str) -> Catalogue:
    """The books of Open Library that we show, worked out again from its files."""
    shown = scans_we_open(database_url)
    return open_library_books.to_catalogue(
        open_library_books.with_genres(work)
        for work in open_library_books.candidates(open_files(data))
        if shown.get(FIRST_OPEN_LIBRARY_ID + work.number) == work.scan_id
    )


def write_changes(changes: list[Change], report_file: Path) -> None:
    with report_file.open("w", encoding="utf-8", newline="") as file:
        csv.writer(file).writerows([Change._fields, *changes])
    counts = Counter(change.what for change in changes)
    print("Changed: " + (", ".join(f"{n} {what}" for what, n in counts.items()) or "nothing"))


def run_open_library(data: Path, size: int) -> int:
    database_url = os.environ["PIPELINE_DB_URL"]
    chosen = choose(open_library_books.candidates(open_files(data)), size, database_url)
    result = open_library_books.to_catalogue(chosen)
    print("\n" + report.as_text(result))
    return load(database_url, result)


def load(database_url: str, catalogue: Catalogue) -> int:
    try:
        save(database_url, catalogue, report.count(catalogue))
    except (CatalogueShrankError, DatabaseTooBigError) as error:
        print(f"\nStopped: {error}", file=sys.stderr)
        return 1
    tidy(database_url)
    print("\nSaved to the database.")
    return 0


def read_gutenberg(data: Path, limit: int | None = None) -> Catalogue:
    print("Downloaded new files" if download(data) else "Using the saved files")
    records = islice(read_records(data / RDF_NAME), limit)
    return build(records, read_csv(data / CSV_NAME), datetime.now(UTC).year)


def run(data: Path, dry_run: bool, limit: int | None) -> int:
    database_url = os.environ.get("PIPELINE_DB_URL", "")
    if not dry_run and not database_url:
        print("Set PIPELINE_DB_URL, or use --dry-run.", file=sys.stderr)
        return 1

    result = read_gutenberg(data, limit)
    csv_rows = read_csv(data / CSV_NAME)
    print(report.as_text(result))
    if limit is None:
        print("\n" + report.compare_with_csv(result.books, csv_rows))

    if dry_run:
        print("\nDry run: the database was not touched.")
        return 0
    return load(database_url, result)
