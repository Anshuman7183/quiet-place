import json
from pathlib import Path
from typing import Any

import pytest

from quiet_place_pipeline import open_links, open_scans

PDF = {"name": "a book.pdf", "format": "Text PDF"}


@pytest.mark.parametrize(
    ("scan", "reason"),
    [
        ({"metadata": {"title": "A book"}, "files": [PDF]}, None),
        ({}, "removed"),
        ({"is_dark": True}, "removed"),
        ({"metadata": {"access-restricted-item": "true"}, "files": [PDF]}, "borrowing"),
        ({"metadata": {}, "files": [{**PDF, "private": "true"}]}, "no pages"),
        ({"metadata": {}, "files": [{"name": "thumb.jpg", "format": "Item Tile"}]}, "no pages"),
    ],
)
def test_who_can_read_a_scan(scan: dict[str, Any], reason: str | None) -> None:
    found = open_links.problem(scan)
    assert found is None if reason is None else reason in (found or "")


def test_a_link_counts_only_if_a_real_file_opens(monkeypatch: pytest.MonkeyPatch) -> None:
    asked: list[str] = []
    book = json.dumps({"metadata": {"title": "A book"}, "files": [PDF]}).encode()

    def get(address: str, only_look: bool = False) -> tuple[int, bytes]:
        asked.append(address)
        return (403 if "needs-login" in address and only_look else 200), book

    monkeypatch.setattr(open_links, "get", get)
    monkeypatch.setattr(open_links, "WAIT", 0)
    assert open_links.check_links(["open1", "open2", "open3", "needs-login"], 300) == 0.75
    assert "https://archive.org/download/open1/a%20book.pdf" in asked


def test_reads_the_list_of_open_scans_page_by_page(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    pages = [
        {
            "items": [{"identifier": "a", "month": 3, "downloads": 9, "title": "Emma,  a novel"}],
            "total": 2,
            "cursor": "next",
        },
        {"items": [{"identifier": "b", "creator": ["Marx, Karl", "Engels"]}], "total": 1},
    ]
    questions: list[dict[str, str]] = []

    def ask(params: dict[str, str]) -> dict[str, Any]:
        questions.append(dict(params))
        return pages[len(questions) - 1]

    monkeypatch.setattr(open_scans, "ask", ask)
    monkeypatch.setattr(open_scans, "WAIT", 0)
    open_scans.save_open_scans(tmp_path / "scans.csv", 1930)

    assert (tmp_path / "scans.csv").read_text().splitlines() == [
        "identifier,month,downloads,title,creator",
        'a,3,9,"Emma, a novel",',
        'b,0,0,,"Marx, Karl; Engels"',
    ]
    assert "NOT access-restricted-item:true" in questions[0]["q"]
    assert "1930-12-31" in questions[0]["q"]
    assert questions[1]["cursor"] == "next"
