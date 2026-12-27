import logging

import httpx2

from app.settings import Settings

logger = logging.getLogger(__name__)


async def database_is_ready(http: httpx2.AsyncClient, settings: Settings) -> bool:
    """Read one book id through Supabase's Data API, using the public key."""
    try:
        response = await http.get(
            f"{str(settings.supabase_url).rstrip('/')}/rest/v1/books",
            params={"select": "id", "limit": "1"},
            headers={"apikey": settings.supabase_publishable_key},
        )
        response.raise_for_status()
    except httpx2.HTTPError as error:
        logger.warning(
            "Database check failed", extra={"details": {"reason": repr(error)}}
        )
        return False
    return True
