"""Search by meaning: which summaries say nearly the same as a description?

A small open model has a list of 256 numbers (a vector) for every word. The vector of a
text is the average of its words. Texts about the same things point the same way, so the
best books are those with the largest product. Nothing leaves this service.
"""

import asyncio
import io
import logging
import time
from collections.abc import Sequence
from pathlib import Path
from typing import Annotated, Any

import httpx2
import numpy as np
from fastapi import APIRouter, HTTPException, Query
from numpy.typing import NDArray
from pydantic import BaseModel
from safetensors.numpy import load_file  # pyright: ignore[reportUnknownVariableType]
from tokenizers import Tokenizer

from app.settings import Settings

logger = logging.getLogger(__name__)

LONGEST = 256  # word parts of one text
HOW_MANY = 40
ROWS = 20_000  # compared at once, so that the memory stays small
RETRY_AFTER = 60  # seconds

Floats = NDArray[np.float32]


class Model:
    """minishlab/potion-base-8M (MIT licence). The Docker image brings the files."""

    def __init__(self, folder: Path) -> None:
        self.tokenizer: Any = Tokenizer.from_file(str(folder / "tokenizer.json"))
        self.unknown: int | None = self.tokenizer.token_to_id("[UNK]")
        self.words: Floats = load_file(folder / "model.safetensors")["embeddings"]

    def vectors(self, texts: Sequence[str]) -> Floats:
        """One row for each text, with the length 1, or 0 if no word is known."""
        rows = np.zeros((len(texts), self.words.shape[1]), dtype=np.float32)
        found = self.tokenizer.encode_batch(list(texts), add_special_tokens=False)
        for row, parts in zip(rows, found, strict=True):
            known = [part for part in parts.ids if part != self.unknown][:LONGEST]
            if known:
                row[:] = self.words[known].mean(axis=0)
        return rows / np.maximum(np.linalg.norm(rows, axis=1, keepdims=True), 1e-9)


class Library:
    """The vectors of all books with a summary, one byte for each number."""

    def __init__(self, ids: NDArray[np.int32], vectors: NDArray[np.int8]) -> None:
        self.ids, self.small = ids, vectors

    @classmethod
    def build(cls, ids: Sequence[int], vectors: Floats) -> "Library":
        small = np.round(vectors * (127 / np.abs(vectors).max())).astype(np.int8)
        return cls(np.array(ids, dtype=np.int32), small)

    @classmethod
    def read(cls, content: bytes) -> "Library":
        with np.load(io.BytesIO(content), allow_pickle=False) as file:
            return cls(file["ids"], file["vectors"])

    def save(self, file: Path) -> None:
        np.savez(file, ids=self.ids, vectors=self.small)

    def closest(self, vector: Floats, how_many: int = HOW_MANY) -> list[int]:
        starts = range(0, len(self.small), ROWS)
        scores = np.concatenate([self.small[at : at + ROWS] @ vector for at in starts])
        best = np.argsort(-scores, kind="stable")[:how_many]
        return [int(book) for book in self.ids[best]]


class Meaning:
    """Loads the model and the vectors with the first question after a start."""

    def __init__(self, http: httpx2.AsyncClient, settings: Settings) -> None:
        self.http, self.settings = http, settings
        self.lock = asyncio.Lock()
        self.loaded: tuple[Model, Library] | None = None
        self.failed_at = -float(RETRY_AFTER)

    async def load(self) -> tuple[Model, Library] | None:
        async with self.lock:
            if self.loaded or time.monotonic() - self.failed_at < RETRY_AFTER:
                return self.loaded
            try:
                answer = await self.http.get(
                    str(self.settings.vectors_url), follow_redirects=True, timeout=30
                )
                answer.raise_for_status()
                model = await asyncio.to_thread(Model, self.settings.model_folder)
                self.loaded = model, Library.read(answer.content)
            except (httpx2.HTTPError, OSError, ValueError, KeyError) as error:
                self.failed_at = time.monotonic()
                details = {"reason": repr(error)}
                logger.warning("No search by meaning", extra={"details": details})
            return self.loaded


class Found(BaseModel):
    books: list[int]  # the best one first


def meaning_router(http: httpx2.AsyncClient, settings: Settings) -> APIRouter:
    router = APIRouter()
    meaning = Meaning(http, settings)

    @router.get("/meaning")
    async def find_by_meaning(  # pyright: ignore[reportUnusedFunction]
        q: Annotated[str, Query(min_length=3, max_length=200)],
    ) -> Found:
        """The books whose summaries fit a description. The words are in no log."""
        loaded = await meaning.load()
        if loaded is None:
            raise HTTPException(503, "The vectors are not here.")
        model, library = loaded
        vector = model.vectors([q])[0]
        if not vector.any():
            return Found(books=[])
        return Found(books=await asyncio.to_thread(library.closest, vector))

    return router
