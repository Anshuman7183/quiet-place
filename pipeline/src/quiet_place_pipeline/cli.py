"""The command line.

quiet-place-pipeline catalogue [--dry-run] [--limit N]    Project Gutenberg, every week

By hand, a few times a year:
quiet-place-pipeline open-library-dump      1. download the part of the dump that we need
quiet-place-pipeline open-library-scans     2. download the list of open scans
quiet-place-pipeline open-library --size N  3. choose the best N books and load them
quiet-place-pipeline check-links --count N  4. open N random links as a visitor
quiet-place-pipeline open-library-summaries    only after a change in summaries.py: take
                                               summaries away without loading the books again
"""

import argparse
import os
import sys
from collections import Counter
from datetime import UTC, datetime
from itertools import islice
from pathlib import Path

from quiet_place_pipeline import open_library, open_library_books, report
from quiet_place_pipeline.catalogue import Catalogue, build
from quiet_place_pipeline.download import CSV_NAME, RDF_NAME, download
from quiet_place_pipeline.gutenberg import read_csv, read_records
from quiet_place_pipeline.load import (
    CatalogueShrankError,
    DatabaseTooBigError,
    gutenberg_titles,
    remove_summaries,
    save,
    scan_ids,
)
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
    for command in (catalogue, dump, scans, books, summaries):
        command.add_argument("--data", type=Path, help="folder for the files")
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
            works = open_library_books.candidates(options.data, options.data / SCANS)
            books = list(open_library_books.without_summary(works))
            print(f"{remove_summaries(os.environ['PIPELINE_DB_URL'], books)} summaries removed")
        case "check-links":
            share = check_links(scan_ids(os.environ["PIPELINE_DB_URL"]), options.count)
            sys.exit(0 if share >= ENOUGH_LINKS else 1)
        case _:
            sys.exit(run(options.data, options.dry_run, options.limit))


def run_open_library(data: Path, size: int) -> int:
    database_url = os.environ["PIPELINE_DB_URL"]
    ours = open_library_books.Shelf()
    for title, names in gutenberg_titles(database_url):
        ours.add(title, names)
    reasons: Counter[str] = Counter()
    works = open_library_books.candidates(data, data / SCANS)
    chosen = open_library_books.choose(works, ours, size, reasons)
    print("Left out")
    print("\n".join(f"  {count:>7}  {reason}" for reason, count in reasons.most_common()))
    result = open_library_books.to_catalogue(chosen)
    print("\n" + report.as_text(result))
    return load(database_url, result)


def load(database_url: str, catalogue: Catalogue) -> int:
    try:
        save(database_url, catalogue, report.count(catalogue))
    except (CatalogueShrankError, DatabaseTooBigError) as error:
        print(f"\nStopped: {error}", file=sys.stderr)
        return 1
    print("\nSaved to the database.")
    return 0


def run(data: Path, dry_run: bool, limit: int | None) -> int:
    database_url = os.environ.get("PIPELINE_DB_URL", "")
    if not dry_run and not database_url:
        print("Set PIPELINE_DB_URL, or use --dry-run.", file=sys.stderr)
        return 1

    print("Downloaded new files" if download(data) else "Using the saved files")
    csv_rows = read_csv(data / CSV_NAME)
    records = islice(read_records(data / RDF_NAME), limit)
    result = build(records, csv_rows, datetime.now(UTC).year)
    print(report.as_text(result))
    if limit is None:
        print("\n" + report.compare_with_csv(result.books, csv_rows))

    if dry_run:
        print("\nDry run: the database was not touched.")
        return 0
    return load(database_url, result)
