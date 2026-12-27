import json
import logging
from collections.abc import Callable

import httpx2
import pytest
from fastapi.testclient import TestClient
from pydantic import HttpUrl, ValidationError

from app.logs import JsonFormatter
from app.main import create_app
from app.settings import Settings

SITE = "https://quiet-place.test"
Handler = Callable[[httpx2.Request], httpx2.Response]


def client_with(handler: Handler) -> TestClient:
    """The real app, with Supabase replaced by a function."""
    settings = Settings(
        supabase_url=HttpUrl("https://db.test"),
        supabase_publishable_key="test-key",
        allowed_origins=f"{SITE}, http://localhost:3000",
        allowed_origin_regex=r"https://quiet-place-[a-z0-9-]+-owner\.vercel\.app",
    )
    return TestClient(create_app(settings, httpx2.MockTransport(handler)))


def no_calls(request: httpx2.Request) -> httpx2.Response:
    raise AssertionError(f"unexpected outside call to {request.url}")


def test_health_makes_no_outside_call() -> None:
    response = client_with(no_calls).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_ready_reads_books_with_the_public_key() -> None:
    seen: list[httpx2.Request] = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        seen.append(request)
        return httpx2.Response(200, json=[])

    response = client_with(answer).get("/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
    assert str(seen[0].url) == "https://db.test/rest/v1/books?select=id&limit=1"
    assert seen[0].headers["apikey"] == "test-key"


def refuse(_: httpx2.Request) -> httpx2.Response:
    return httpx2.Response(401)


def time_out(_: httpx2.Request) -> httpx2.Response:
    raise httpx2.ConnectTimeout("too slow")


@pytest.mark.parametrize("handler", [refuse, time_out])
def test_ready_reports_a_database_problem(handler: Handler) -> None:
    response = client_with(handler).get("/ready")
    assert response.status_code == 503
    assert response.json() == {"status": "unavailable", "database": "unreachable"}


@pytest.mark.parametrize(
    ("origin", "allowed"),
    [
        (SITE, True),
        ("https://quiet-place-abc123-owner.vercel.app", True),
        ("https://evil.test", False),
        ("https://quiet-place-abc123-owner.vercel.app.evil.test", False),
    ],
)
def test_only_our_sites_may_call_from_a_browser(origin: str, allowed: bool) -> None:
    response = client_with(no_calls).get("/health", headers={"Origin": origin})
    assert response.headers.get("access-control-allow-origin") == (
        origin if allowed else None
    )


def test_missing_settings_stop_the_app(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_PUBLISHABLE_KEY", raising=False)
    with pytest.raises(ValidationError):
        create_app()


def test_logs_are_json() -> None:
    record = logging.LogRecord("test", logging.INFO, "", 0, "Hello %s", ("you",), None)
    record.details = {"status": 200}
    line = json.loads(JsonFormatter().format(record))
    assert line["message"] == "Hello you"
    assert line["level"] == "INFO"
    assert line["status"] == 200
