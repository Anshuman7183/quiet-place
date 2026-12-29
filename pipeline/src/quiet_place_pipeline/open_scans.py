"""Asks the Internet Archive which old books anyone can open without logging in.

The Archive marks a scan that is only for borrowing with "access-restricted-item".
Its documented way to read long lists is the scraping API, 10,000 scans at a time:
https://archive.org/help/aboutsearch.htm
"""

import csv
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Iterator
from pathlib import Path
from typing import Any

ADDRESS = "https://archive.org/services/search/v1/scrape"
CLIENT = "library-catalogue/1.0"
FIELDS = ["identifier", "month", "downloads", "title", "creator"]
PAGE = 10_000
WAIT = 1.0  # seconds between two requests
TRIES = 6


def open_books(last_year: int) -> dict[str, str]:
    """The question we ask: open texts up to a year that Open Library knows."""
    return {
        "q": "mediatype:texts AND openlibrary_edition:* AND NOT access-restricted-item:true"
        f" AND date:[1400-01-01 TO {last_year}-12-31]",
        "fields": ",".join(FIELDS),
        "count": str(PAGE),
    }


def ask(params: dict[str, str]) -> dict[str, Any]:
    """One page. Waits longer after each failure, as long as the Archive asks for."""
    request = urllib.request.Request(  # noqa: S310  # the address is fixed above
        f"{ADDRESS}?{urllib.parse.urlencode(params)}", headers={"User-Agent": CLIENT}
    )
    for attempt in range(1, TRIES + 1):
        wait = 5 * 2**attempt
        try:
            with urllib.request.urlopen(request, timeout=180) as reply:  # noqa: S310
                return json.load(reply)
        except urllib.error.HTTPError as error:
            busy = error.code == 429 or error.code >= 500
            if attempt == TRIES or not busy:
                raise
            asked = error.headers.get("Retry-After") or ""
            wait = int(asked) if asked.isdigit() else wait
        except (urllib.error.URLError, TimeoutError):
            if attempt == TRIES:
                raise
        time.sleep(wait)
    raise AssertionError("unreachable")


def read_all(last_year: int) -> Iterator[dict[str, Any]]:
    params = open_books(last_year)
    done = 0
    while True:
        page = ask(params)
        yield from page["items"]
        done += len(page["items"])
        print(f"{done} scans, {page['total']} left when this page was asked", flush=True)
        if "cursor" not in page:
            return
        params["cursor"] = page["cursor"]
        time.sleep(WAIT)


def as_row(scan: dict[str, Any]) -> dict[str, Any]:
    """One line of the file. A scan can have several titles or creators, or none."""
    row = {"month": 0, "downloads": 0} | scan
    for field in ("title", "creator"):
        value = scan.get(field) or ""
        row[field] = " ".join("; ".join([value] if isinstance(value, str) else value).split())
    return row


def save_open_scans(file: Path, last_year: int) -> None:
    """Write every open scan with its title, its writers, and its views in the last 30 days
    and in all."""
    file.parent.mkdir(parents=True, exist_ok=True)
    partial = file.with_suffix(".partial")
    with partial.open("w", encoding="utf-8", newline="") as out:
        writer = csv.DictWriter(out, FIELDS, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(map(as_row, read_all(last_year)))
    partial.replace(file)
