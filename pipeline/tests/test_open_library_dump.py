import re
from pathlib import Path

import duckdb
import pytest

from quiet_place_pipeline import open_library

EDITION = (
    "select {key} as key, 'A Title' as title, null as subtitle, '[\"/works/OL1W\"]' as work_keys,"
    " '[\"/authors/OL1A\"]' as author_keys, {scan} as ocaid, {date} as publish_date,"
    " null as languages, null as subjects, null as genres, null as series, null as publishers,"
    " null as by_statement, null as contributions, null as description,"
    " null as lc_classifications, null as dewey_decimal_class, 100 as number_of_pages,"
    " {isbn} as isbn_10, null as isbn_13"
)
ROWS = {
    "editions": [
        [
            EDITION.format(key="'a'", scan="'scan1'", date="'c1894.'", isbn="null"),
            EDITION.format(key="'b'", scan="'scan2'", date="'April 1, 1931'", isbn="null"),
            EDITION.format(key="'c'", scan="null", date="'1850'", isbn="null"),
        ],
        [EDITION.format(key="'d'", scan="'scan4'", date="'1900'", isbn="'[\"0140328726\"]'")],
    ],
    "works": [
        [
            f"select '/works/OL{n}W' as key, 'A Title' as title, null as subtitle,"
            " '[\"/authors/OL2A\"]' as author_keys, null as description, null as subjects,"
            " null as subject_people, null as subject_places, null as subject_times,"
            " null as lc_classifications, null as first_publish_date"
            for n in (1, 2)
        ]
    ],
    "authors": [
        [
            f"select '/authors/OL{n}A' as key, 'Name' as name, null as personal_name,"
            " null as birth_date, null as death_date, null as entity_type"
            for n in (1, 2, 3)
        ]
    ],
    "reading-log": [["select '/works/OL1W' as work_key"], ["select '/works/OL1W' as work_key"]],
}


def test_keeps_old_editions_with_a_scan(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(open_library, "FILES", {name: len(files) for name, files in ROWS.items()})

    def fetch(address: str, target: Path) -> None:
        match = re.search(r"/data/([\w-]+)/\1-(\d+)\.parquet$", address)
        assert match
        rows = " union all ".join(ROWS[match[1]][int(match[2])])
        duckdb.execute(f"copy ({rows}) to '{target.as_posix()}' (format parquet)")  # noqa: S608

    rows = open_library.extract(tmp_path, 1930, fetch)

    assert rows == {
        "editions": 2,  # not the one of 1931, and not the one without a scan
        "edition_counts": 2,
        "works": 1,
        "authors": 2,  # the authors of the work and of its editions
        "reader_counts": 2,
    }

    def saved(query: str) -> list[tuple[object, ...]]:
        return duckdb.execute(query.replace("FOLDER", tmp_path.as_posix())).fetchall()

    assert saved("select key, year, has_isbn from 'FOLDER/editions.parquet' order by key") == [
        ("a", 1894, False),
        ("d", 1900, True),
    ]
    # All four editions count, from both files.
    assert saved("from 'FOLDER/edition_counts.parquet'") == [("/works/OL1W", 4)]
    assert saved("from 'FOLDER/reader_counts.parquet'") == [("/works/OL1W", 2)]
