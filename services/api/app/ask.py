"""Answers a question about a book, with quotes that our own code has checked."""

import asyncio
import logging
from typing import Annotated, Literal

import httpx2
from pydantic import BaseModel, Field, SecretStr, StringConstraints

from app.books import BookNotThere, Books
from app.gemini import ModelBusy, ModelFailed, Quote, ask_gemini
from app.quotes import find_quote
from app.settings import Settings

logger = logging.getLogger(__name__)

MOST_LETTERS = 20_000  # that go to the model with one question
MOST_BLOCKS = 40  # in one passage

Number = Annotated[int, Field(ge=0, le=10_000_000)]


# Secret, so that it can't get into a log by accident.
Code = Annotated[SecretStr, Field(max_length=200)]


class Question(BaseModel):
    code: Code = SecretStr("")
    book: Annotated[int, Field(ge=1, le=999_999_999)]
    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=300)
    ]
    # The browser finds the passages and sends only their numbers. So nobody can send
    # another text to the model.
    passages: Annotated[list[tuple[Number, Number]], Field(min_length=1, max_length=14)]
    # The last block that the reader has read. None means "search the whole book".
    read_until: Number | None


class Answer(BaseModel):
    # "passages": no answer that we can prove, so the reader shows the passages.
    status: Literal["answer", "not_in_book", "passages", "limit"]
    answer: str = ""
    quotes: list[Quote] = []


def choose_blocks(question: Question, book: list[str]) -> list[tuple[int, str]]:
    """The wanted blocks in the order of the book. Later ones than read are left out."""
    until = len(book) - 1
    if question.read_until is not None:
        until = min(until, question.read_until)
    chosen: dict[int, str] = {}
    letters = 0
    for first, last in question.passages:
        for number in range(first, min(last, first + MOST_BLOCKS - 1, until) + 1):
            text = book[number]
            if number in chosen or not text.strip():
                continue
            letters += len(text)
            if letters > MOST_LETTERS:
                return sorted(chosen.items())
            chosen[number] = text
    return sorted(chosen.items())


class Assistant:
    def __init__(self, http: httpx2.AsyncClient, settings: Settings) -> None:
        self._http = http
        self._settings = settings
        self._books = Books(http, str(settings.site_url))
        self._few_at_once = asyncio.Semaphore(4)

    async def answer(self, question: Question) -> Answer:
        key = self._settings.gemini_api_key
        if key is None:
            return Answer(status="passages")
        try:
            async with self._few_at_once:
                blocks = choose_blocks(
                    question, await self._books.blocks(question.book)
                )
                if not blocks:
                    return Answer(status="not_in_book")
                found = await ask_gemini(
                    self._http,
                    key.get_secret_value(),
                    self._settings.gemini_model,
                    blocks,
                    question.question,
                )
        except ModelBusy as error:
            details = {"limit": str(error)[:300]}
            logger.warning("Free limit reached", extra={"details": details})
            return Answer(status="limit")
        except (BookNotThere, ModelFailed, httpx2.HTTPError, ValueError) as error:
            # Never the question itself. Readers can write private things.
            details = {"kind": type(error).__name__, "reason": str(error)[:200]}
            logger.warning("No answer", extra={"details": details})
            return Answer(status="passages")
        if not found.found:
            return Answer(status="not_in_book")

        texts = dict(blocks)
        quotes = [
            Quote(block=quote.block, text=text)
            for quote in found.quotes[:3]
            if (text := find_quote(quote.text, texts.get(quote.block, "")))
        ]
        thrown = len(found.quotes) - len(quotes)
        logger.info(
            "Answer", extra={"details": {"quotes": len(quotes), "thrown": thrown}}
        )
        if not quotes or not found.answer.strip():
            return Answer(status="passages")
        return Answer(status="answer", answer=found.answer.strip()[:800], quotes=quotes)
