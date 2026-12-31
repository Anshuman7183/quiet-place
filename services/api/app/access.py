"""Who may use the AI: everybody, only people with the access code, or nobody."""

import hmac
from hashlib import sha256
from typing import Literal

from fastapi import HTTPException, status
from pydantic import SecretStr

from app.limits import Limits
from app.settings import Settings

# "open": no code is set. "code": it is needed. "off": there is no key for the AI.
Mode = Literal["open", "code", "off"]


def digest(code: str) -> bytes:
    return sha256(code.strip().encode()).digest()


class Door:
    def __init__(self, settings: Settings) -> None:
        code = settings.ask_access_code
        key = settings.gemini_api_key
        # An empty setting counts as missing.
        right = code.get_secret_value().strip() if code else ""
        has_key = bool(key and key.get_secret_value().strip())
        self._right = digest(right)
        self.mode: Mode = "off" if not has_key else "code" if right else "open"
        # Only wrong tries are counted here.
        self._wrong = Limits(
            settings.wrong_codes_a_minute,
            settings.wrong_codes_a_day,
            settings.all_wrong_codes_a_day,
        )

    def check(self, code: SecretStr, visitor: str) -> None:
        """Raises an error for everybody who may not come in."""
        if self.mode == "off":
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Turned off")
        if self.mode == "open":
            return
        if not code.get_secret_value().strip():
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "No access code")
        # After too many tries the right code doesn't help either. Otherwise somebody
        # could go on guessing and would notice the right one.
        if not self._wrong.has_room(visitor):
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many tries")
        # Two digests of the same length, compared in the same time for every code.
        if not hmac.compare_digest(digest(code.get_secret_value()), self._right):
            self._wrong.allows(visitor)
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong access code")
