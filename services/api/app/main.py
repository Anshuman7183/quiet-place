import logging
import time
from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Literal

import httpx2
from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.database import database_is_ready
from app.logs import set_up_logging
from app.meaning import meaning_router
from app.settings import Settings

logger = logging.getLogger(__name__)


class Health(BaseModel):
    status: Literal["ok"] = "ok"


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

    @app.middleware("http")
    async def log_request(  # pyright: ignore[reportUnusedFunction]
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        start = time.perf_counter()
        response = await call_next(request)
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
        allow_methods=["GET"],
    )

    app.include_router(meaning_router(http, config))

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

    return app
