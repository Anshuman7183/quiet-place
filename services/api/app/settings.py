from pydantic import HttpUrl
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

    @property
    def origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.allowed_origins.split(",")
            if origin.strip()
        ]
