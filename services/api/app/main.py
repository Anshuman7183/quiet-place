import logging
import re
import time
from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Literal

import httpx2
from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.access import Door, Mode
from app.ask import Answer, Assistant, Code, Question
from app.database import database_is_ready
from app.limits import Limits
from app.logs import set_up_logging
from app.settings import Settings

logger = logging.getLogger(__name__)

LARGEST_QUESTION = 4_000  # bytes of the whole request


class Health(BaseModel):
    status: Literal["ok"] = "ok"


class Entry(BaseModel):
    code: Code


class DoorState(BaseModel):
    mode: Mode


class Readiness(BaseModel):
    status: Literal["ok", "unavailable"]
    database: Literal["ok", "unreachable"]


def create_app(
    settings: Settings | None = None, transport: httpx2.AsyncBaseTransport | None = None
) -> FastAPI:
    """Build the app. Tests pass their own settings and a fake network transport."""
    set_up_logging()
    config = settings or Settings()  # pyright: ignore[reportCallIssue]  # read from the environment
    http = httpx2.AsyncClient(timeout=5, transport=transport)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncGenerator[None]:
        yield
        await http.aclose()

    app = FastAPI(title="Quiet Place AI service", lifespan=lifespan)

    def refused(request: Request) -> int | None:
        """Runs before a question is read. Only our own pages may ask."""
        if request.method != "POST":
            return None
        origin = request.headers.get("origin", "")
        pattern = config.allowed_origin_regex
        if origin not in config.origins and not (
            pattern and re.fullmatch(pattern, origin)
        ):
            return status.HTTP_403_FORBIDDEN
        length = request.headers.get("content-length", "")
        if not length.isdigit() or int(length) > LARGEST_QUESTION:
            return status.HTTP_413_CONTENT_TOO_LARGE
        return None

    @app.middleware("http")
    async def log_request(  # pyright: ignore[reportUnusedFunction]
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        start = time.perf_counter()
        no = refused(request)
        response = Response(status_code=no) if no else await call_next(request)
        # The visitor's address is left out on purpose.
        details = {
            "method": request.method,
            "path": request.url.path,
            "status": response.status_code,
            "ms": round((time.perf_counter() - start) * 1000, 1),
        }
        logger.info("Request", extra={"details": details})
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.origins,
        allow_origin_regex=config.allowed_origin_regex,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    @app.get("/health")
    async def health() -> Health:  # pyright: ignore[reportUnusedFunction]
        """The process is alive. Makes no outside calls."""
        return Health()

    @app.get("/ready", responses={503: {"model": Readiness}})
    async def ready(response: Response) -> Readiness:  # pyright: ignore[reportUnusedFunction]
        """The service can do its work: the database answers."""
        if await database_is_ready(http, config):
            return Readiness(status="ok", database="ok")
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return Readiness(status="unavailable", database="unreachable")

    assistant = Assistant(http, config)
    limits = Limits(
        config.questions_a_minute, config.questions_a_day, config.all_questions_a_day
    )

    door = Door(config)

    def visitor_of(request: Request) -> str:
        # Cloudflare stands before Render and writes this header itself.
        return request.headers.get("cf-connecting-ip") or (
            request.client.host if request.client else ""
        )

    @app.get("/door")
    async def door_state() -> DoorState:  # pyright: ignore[reportUnusedFunction]
        """Whether a reader needs an access code."""
        return DoorState(mode=door.mode)

    @app.post("/code", status_code=status.HTTP_204_NO_CONTENT)
    async def code(entry: Entry, request: Request) -> None:  # pyright: ignore[reportUnusedFunction]
        """Whether an access code is right."""
        door.check(entry.code, visitor_of(request))

    @app.post("/ask")
    async def ask(question: Question, request: Request) -> Answer:  # pyright: ignore[reportUnusedFunction]
        """An answer from the book, with quotes that were checked."""
        visitor = visitor_of(request)
        door.check(question.code, visitor)
        if not limits.allows(visitor):
            return Answer(status="limit")
        return await assistant.answer(question)

    return app
