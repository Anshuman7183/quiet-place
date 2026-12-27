"""The command line: quiet-place-pipeline catalogue [--dry-run] [--limit N]"""

import argparse
import os
import sys
from datetime import UTC, datetime
from itertools import islice
from pathlib import Path

from quiet_place_pipeline import report
from quiet_place_pipeline.catalogue import build
from quiet_place_pipeline.download import CSV_NAME, RDF_NAME, download
from quiet_place_pipeline.gutenberg import read_csv, read_records
from quiet_place_pipeline.load import CatalogueShrankError, save


def main() -> None:
    parser = argparse.ArgumentParser(prog="quiet-place-pipeline")
    commands = parser.add_subparsers(dest="command", required=True)
    catalogue = commands.add_parser("catalogue", help="build the catalogue and load it")
    catalogue.add_argument("--dry-run", action="store_true", help="do not touch the database")
    catalogue.add_argument("--limit", type=int, help="read only this many records")
    catalogue.add_argument("--data", type=Path, default=Path("data"), help="folder for the files")
    options = parser.parse_args()
    sys.exit(run(options.data, options.dry_run, options.limit))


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
    try:
        save(database_url, result, report.count(result))
    except CatalogueShrankError as error:
        print(f"\nStopped: {error}", file=sys.stderr)
        return 1
    print("\nSaved to the database.")
    return 0
