"""Asks the search of today the 40 descriptions and writes keyword.json."""

import json
import os
import subprocess
from pathlib import Path

from meaning_test.descriptions import DESCRIPTIONS

QUERY = "select public.search_books(query => :'words');"


def ask(words: str) -> list[int]:
    # psql is on every machine of GitHub, so this needs no package.
    command = [
        "psql",
        os.environ["LIVE_DB_URL"],
        "-X",
        "-At",
        "--set",
        f"words={words}",
    ]
    answer = subprocess.run(  # noqa: S603
        command, input=QUERY, capture_output=True, text=True, check=True
    )
    return [book["id"] for book in json.loads(answer.stdout)["books"]]


if __name__ == "__main__":
    found = [ask(words) for words, *_ in DESCRIPTIONS]
    Path("keyword.json").write_text(json.dumps(found))
