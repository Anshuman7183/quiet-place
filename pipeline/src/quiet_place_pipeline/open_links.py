"""Opens random links to scans, as a visitor who is not logged in.

It uses the Internet Archive's metadata API:
https://archive.org/developers/md-read.html
The Archive's page for bots shows 4 requests at once with a pause of a second. We
stay below that: https://archive.org/developers/bots.html
"""

import json
import random
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from collections.abc import Sequence
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from quiet_place_pipeline.open_scans import CLIENT

AT_ONCE = 3
WAIT = 1.0  # seconds after each scan
SEED = 2026  # fixed, so a second run checks the same scans
# What the Archive's book reader needs, or what a visitor can download.
READABLE = ("Text PDF", "Image Container PDF", "DjVuTXT", "EPUB", "Single Page Processed JP2 ZIP")


def get(address: str, only_look: bool = False) -> tuple[int, bytes]:
    """The answer to one request. "only_look" asks if a file opens, without its content."""
    request = urllib.request.Request(  # noqa: S310  # only archive.org, see below
        address, headers={"User-Agent": CLIENT}, method="HEAD" if only_look else "GET"
    )
    for attempt in range(1, 5):
        try:
            with urllib.request.urlopen(request, timeout=60) as reply:  # noqa: S310
                return reply.status, reply.read()
        except urllib.error.HTTPError as error:
            if error.code != 429 and error.code < 500:
                return error.code, b""
            asked = error.headers.get("Retry-After") or ""
        except (urllib.error.URLError, TimeoutError):
            asked = ""
        time.sleep(int(asked) if asked.isdigit() else 5 * 2**attempt)
    return 0, b""


def problem(scan: dict[str, Any]) -> str | None:
    """Why this scan cannot be read, from its metadata. None if it can."""
    if not scan or scan.get("is_dark"):
        return "removed from the Archive"
    if str(scan.get("metadata", {}).get("access-restricted-item", "")).lower() == "true":
        return "only for borrowing"
    if not readable_file(scan):
        return "has no pages to read"
    return None


def readable_file(scan: dict[str, Any]) -> str | None:
    for file in scan.get("files", []):
        if file.get("format") in READABLE and file.get("private") != "true":
            return file["name"]
    return None


def check(scan_id: str) -> str | None:
    quoted = urllib.parse.quote(scan_id)
    status, body = get(f"https://archive.org/metadata/{quoted}")
    if status != 200:
        return f"the Archive answered {status or 'nothing'}"
    scan = json.loads(body)
    reason = problem(scan)
    if reason:
        return reason
    # Open one real file too. A file that needs a login answers 401 or 403.
    name = urllib.parse.quote(readable_file(scan) or "")
    status, _ = get(f"https://archive.org/download/{quoted}/{name}", only_look=True)
    return None if status == 200 else f"the file answered {status or 'nothing'}"


def visit(scan_id: str) -> str | None:
    reason = check(scan_id)
    time.sleep(WAIT)
    return reason


def check_links(scan_ids: Sequence[str], count: int) -> float:
    """Check random scans and print what does not open. Returns the share that does."""
    chosen = random.Random(SEED).sample(sorted(scan_ids), min(count, len(scan_ids)))  # noqa: S311
    results: Counter[str] = Counter()
    with ThreadPoolExecutor(AT_ONCE) as workers:
        for done, (scan_id, reason) in enumerate(
            zip(chosen, workers.map(visit, chosen), strict=True), 1
        ):
            results[reason or "opens"] += 1
            if reason:
                print(f"  https://archive.org/details/{scan_id}: {reason}", flush=True)
            if done % 50 == 0:
                print(f"  {done} checked", flush=True)
    share = results["opens"] / len(chosen)
    print(f"{results['opens']} of {len(chosen)} links open without logging in ({share:.1%})")
    print(dict(results))
    return share
