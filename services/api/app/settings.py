from pydantic import HttpUrl, SecretStr
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Read from environment variables. The app does not start if one is missing."""

    supabase_url: HttpUrl
    # The publishable key is public by design: row-level security limits it to reading.
    supabase_publishable_key: str
    # Sites that may call this service from a browser, separated by commas.
    allowed_origins: str = "http://localhost:3000"
    # Matches the changing addresses of Vercel preview links.
    allowed_origin_regex: str | None = None

    # Our own site. It has the texts of the books in its cache.
    site_url: HttpUrl = HttpUrl("https://quiet-place-eight.vercel.app")
    # Secret, so only in Render's settings. Without it, nobody gets the AI.
    gemini_api_key: SecretStr | None = None
    # Secret too. If it is set, only people who know it get the AI.
    ask_access_code: SecretStr | None = None
    gemini_model: str = "gemini-3.5-flash-lite"
    # Limits for one visitor, and for all of them together. The last one must stay below
    # the free limit of Google, which only the owner can see.
    questions_a_minute: int = 5
    questions_a_day: int = 40
    all_questions_a_day: int = 40
    # The same for wrong access codes.
    wrong_codes_a_minute: int = 5
    wrong_codes_a_day: int = 20
    all_wrong_codes_a_day: int = 500

    @property
    def origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.allowed_origins.split(",")
            if origin.strip()
        ]
