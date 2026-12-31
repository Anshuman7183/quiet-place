"""The text of a book, from our own site. It never comes from Project Gutenberg."""

from asyncio import Lock
from collections import OrderedDict

import httpx2
from pydantic import BaseModel

LARGEST_BOOK = 12_000_000  # bytes. The site itself sends 10 MB at most.
BOOKS_KEPT = 3  # in the 512 MB of the free machine


class BookNotThere(Exception):
    """The site has no complete text of this book for us."""


# Plain text, or text with its marks and a link: ["words", "i", "note1"].
Run = str | list[str]


class Block(BaseModel):
    runs: list[Run] = []
    cells: list[list[Run]] = []  # only in the row of a table


class Part(BaseModel):
    """One line of the text. The last line has numbers instead of blocks."""

    blocks: list[Block] | int


def words_of(block: Block) -> str:
    """The plain words of a block, joined in the same way as in the browser."""
    return " ".join(
        "".join(run if isinstance(run, str) else run[0] for run in runs)
        for runs in block.cells or [block.runs]
    )


class Books:
    """
    The site keeps a book in Vercel's cache for a month, so a question costs Project
    Gutenberg nothing. The last few books also stay in memory here.
    """

    def __init__(self, http: httpx2.AsyncClient, site: str) -> None:
        self._http = http
        self._site = site.rstrip("/")
        self._kept: OrderedDict[int, list[str]] = OrderedDict()
        self._one_at_a_time = Lock()

    async def blocks(self, book: int) -> list[str]:
        async with self._one_at_a_time:
            if book not in self._kept:
                self._kept[book] = await self._fetch(book)
            self._kept.move_to_end(book)
            while len(self._kept) > BOOKS_KEPT:
                self._kept.popitem(last=False)
            return self._kept[book]

    async def _fetch(self, book: int) -> list[str]:
        blocks: list[str] = []
        size = 0
        # The site gives a text only to its own pages and to this service.
        async with self._http.stream(
            "GET",
            f"{self._site}/api/text/{book}",
            headers={"Sec-Fetch-Site": "same-origin"},
            timeout=60,
        ) as response:
            if response.status_code != 200:
                raise BookNotThere(f"The site answered {response.status_code}")
            async for line in response.aiter_lines():
                size += len(line)
                if size > LARGEST_BOOK:
                    raise BookNotThere("This book is too large")
                if not line:
                    continue
                part = Part.model_validate_json(line)
                if isinstance(part.blocks, int):  # the last line
                    if part.blocks == len(blocks):
                        return blocks
                    break
                blocks.extend(words_of(block) for block in part.blocks)
        raise BookNotThere("The text broke off")
