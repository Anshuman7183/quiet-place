"""Fetches Gutenberg's two ready-made catalogue files, at most once a week."""

import shutil
import time
import urllib.request
from datetime import UTC, date, datetime
from pathlib import Path

FEEDS = "https://www.gutenberg.org/cache/epub/feeds/"
CSV_NAME = "pg_catalog.csv"
RDF_NAME = "rdf-files.tar.bz2"
DATE_NAME = "downloaded-on.txt"
MAX_AGE_DAYS = 7


def is_fresh(folder: Path, today: date) -> bool:
    """True if the saved copy is less than 7 days old, counted in whole days."""
    stamp = folder / DATE_NAME
    if not stamp.exists():
        return False
    return (today - date.fromisoformat(stamp.read_text().strip())).days < MAX_AGE_DAYS


def download(folder: Path) -> bool:
    """Make sure the files are in the folder. Returns True if they are new.

    A refusal from Gutenberg raises an error and stops the job. We never retry
    or try another address, because that is how a polite client gets blocked.
    """
    today = datetime.now(UTC).date()
    if is_fresh(folder, today):
        return False

    folder.mkdir(parents=True, exist_ok=True)
    for name in (CSV_NAME, RDF_NAME):
        request = urllib.request.Request(  # noqa: S310  # the address is fixed above
            FEEDS + name, headers={"User-Agent": "catalogue-download/1.0"}
        )
        partial = folder / f"{name}.partial"
        with urllib.request.urlopen(request, timeout=120) as reply, partial.open("wb") as file:  # noqa: S310
            shutil.copyfileobj(reply, file)
        partial.replace(folder / name)
        time.sleep(2)
    (folder / DATE_NAME).write_text(today.isoformat())
    return True
