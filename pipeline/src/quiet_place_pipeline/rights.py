"""Decides whether Quiet Place may host a book. This is rule 5 in CLAUDE.md."""

from collections.abc import Sequence
from typing import NamedTuple, Protocol

PUBLIC_DOMAIN_USA = "Public domain in the USA."
YEARS_AFTER_DEATH = 60

# Only the people who wrote, translated or edited the words count here.
ROLES_THAT_COUNT = ("author", "translator", "editor")


class Contributor(Protocol):
    @property
    def role(self) -> str: ...
    @property
    def death_year(self) -> int | None: ...
    @property
    def is_named(self) -> bool: ...


class Decision(NamedTuple):
    status: str
    reason: str


def decide(rights: str, people: Sequence[Contributor], current_year: int) -> Decision:
    """Return "eligible" only when every condition is certain."""
    if rights != PUBLIC_DOMAIN_USA:
        return Decision("link_only", "Not marked as public domain in the USA")

    counted = [person for person in people if person.role in ROLES_THAT_COUNT]
    if not counted:
        return Decision("link_only", "No author, translator or editor is named")
    if not all(person.is_named for person in counted):
        return Decision("link_only", "Credited to Anonymous, Various or Unknown")

    # Every person must pass, so the first one who does not decides the reason.
    for role in ROLES_THAT_COUNT:
        if any(p.death_year is None for p in counted if p.role == role):
            return Decision("link_only", f"The {role}'s death year is unknown")
    for role in ROLES_THAT_COUNT:
        years = [p.death_year for p in counted if p.role == role and p.death_year is not None]
        if any(year + YEARS_AFTER_DEATH >= current_year for year in years):
            return Decision("link_only", f"The {role} died less than 60 full years ago")

    return Decision(
        "eligible",
        "Public domain in the USA, and every author, translator and editor "
        "died more than 60 years ago",
    )
