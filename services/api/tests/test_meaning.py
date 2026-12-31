import logging
from pathlib import Path

import httpx2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from pydantic import HttpUrl
from safetensors.numpy import save_file  # pyright: ignore[reportUnknownVariableType]
from tokenizers import Tokenizer, models, normalizers, pre_tokenizers

from app.main import create_app
from app.make_vectors import text_of
from app.meaning import Library, Model
from app.settings import Settings

# A tiny model: whales and sailors belong to the sea, ghosts and castles to the night.
WORDS = {"[UNK]": 0, "whale": 1, "sailor": 2, "ghost": 3, "castle": 4}
NUMBERS = [[9.0, 9.0], [1.0, 0.0], [0.9, 0.1], [0.0, 1.0], [0.1, 0.9]]
BOOKS = {7: "Whale whale", 8: "Ghost castle", 9: "Sailor ghost"}


@pytest.fixture
def folder(tmp_path: Path) -> Path:
    tokenizer = Tokenizer(models.WordLevel(WORDS, unk_token="[UNK]"))  # noqa: S106
    tokenizer.normalizer = normalizers.Lowercase()  # pyright: ignore[reportAttributeAccessIssue]
    tokenizer.pre_tokenizer = pre_tokenizers.Whitespace()  # pyright: ignore[reportAttributeAccessIssue]
    tokenizer.save(str(tmp_path / "tokenizer.json"))
    numbers = np.array(NUMBERS, dtype=np.float32)
    save_file({"embeddings": numbers}, tmp_path / "model.safetensors")
    return tmp_path


@pytest.fixture
def vectors(folder: Path) -> bytes:
    library = Library.build(list(BOOKS), Model(folder).vectors(list(BOOKS.values())))
    library.save(folder / "vectors.npz")
    return (folder / "vectors.npz").read_bytes()


def client(folder: Path, answers: list[httpx2.Response]) -> TestClient:
    """The real app. Each download of the vectors takes the next answer."""

    def handler(request: httpx2.Request) -> httpx2.Response:
        assert str(request.url) == "https://files.test/vectors.npz"
        return answers.pop(0)

    settings = Settings(
        supabase_url=HttpUrl("https://db.test"),
        supabase_publishable_key="test-key",
        vectors_url=HttpUrl("https://files.test/vectors.npz"),
        model_folder=folder,
    )
    return TestClient(create_app(settings, httpx2.MockTransport(handler)))


def test_the_closest_books_come_first(folder: Path, vectors: bytes) -> None:
    # Only one answer: the second question must not download the file again.
    asked = client(folder, [httpx2.Response(200, content=vectors)])
    first = asked.get("/meaning", params={"q": "A sailor and his WHALE"})
    assert first.json() == {"books": [7, 9, 8]}
    second = asked.get("/meaning", params={"q": "castle"})
    assert second.json() == {"books": [8, 9, 7]}


def test_words_that_the_model_does_not_know(folder: Path, vectors: bytes) -> None:
    asked = client(folder, [httpx2.Response(200, content=vectors)])
    assert asked.get("/meaning", params={"q": "qwerty"}).json() == {"books": []}


@pytest.mark.parametrize("q", ["", "ab", "x" * 201])
def test_refuses_questions_of_a_wrong_length(folder: Path, q: str) -> None:
    assert client(folder, []).get("/meaning", params={"q": q}).status_code == 422


@pytest.mark.parametrize(
    "answer", [httpx2.Response(404), httpx2.Response(200, content=b"no such file")]
)
def test_without_vectors_the_service_still_runs(
    folder: Path, answer: httpx2.Response
) -> None:
    asked = client(folder, [answer])
    for _ in range(2):  # the second one doesn't try the download again so soon
        assert asked.get("/meaning", params={"q": "whale"}).status_code == 503
    assert asked.get("/health").status_code == 200


def test_the_question_is_in_no_log(
    folder: Path, vectors: bytes, caplog: pytest.LogCaptureFixture
) -> None:
    with caplog.at_level(logging.INFO):
        client(folder, [httpx2.Response(200, content=vectors)]).get(
            "/meaning", params={"q": "secret whale"}
        )
    assert all(
        "secret" not in str(vars(record))
        for record in caplog.records
        if record.name.startswith("app")
    )


def test_only_the_start_of_a_long_summary_counts() -> None:
    text = text_of({"title": "A", "writers": "B", "summary": "x" * 2_000})
    assert text == "A. B. " + "x" * 900
