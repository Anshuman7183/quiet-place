"""Decides whether Quiet Place may host a book. This is rule 5 in CLAUDE.md."""

from collections.abc import Sequence
from typing import NamedTuple, Protocol

PUBLIC_DOMAIN_USA = "Public domain in the USA."
YEARS_AFTER_DEATH = 60
# Someone born this long ago has certainly been dead for 60 years, even if the
# catalogue doubts the exact years, as it does for Homer and Plato.
YEARS_AFTER_BIRTH = 200

MAIN_ROLES = ("author", "translator", "editor")
# A contributor wrote another part, such as an introduction or notes.
# The remaining role, "other", is for people who wrote none of the words.
ROLES_THAT_COUNT = (*MAIN_ROLES, "contributor")


class Writer(Protocol):
    @property
    def role(self) -> str: ...
    @property
    def birth_year(self) -> int | None: ...
    @property
    def death_year(self) -> int | None: ...
    @property
    def is_named(self) -> bool: ...


class Decision(NamedTuple):
    status: str
    reason: str


def decide(rights: str, people: Sequence[Writer], current_year: int) -> Decision:
    """Return "eligible" only when everyone who wrote any of the words passes."""
    if rights != PUBLIC_DOMAIN_USA:
        return Decision("link_only", "Not marked as public domain in the USA")
    # With only a contributor named, we don't know who wrote the main text.
    if not any(person.role in MAIN_ROLES for person in people):
        return Decision("link_only", "No author, translator or editor is named")

    writers = [person for person in people if person.role in ROLES_THAT_COUNT]
    if not all(person.is_named for person in writers):
        return Decision("link_only", "Credited to Anonymous, Various or Unknown")

    # One person who does not pass is enough, and gives the reason.
    failing = [person for person in writers if not _passes(person, current_year)]
    for role in ROLES_THAT_COUNT:
        if any(p.role == role and p.death_year is None for p in failing):
            return Decision("link_only", f"The {role}'s death year is unknown")
    for role in ROLES_THAT_COUNT:
        if any(p.role == role for p in failing):
            return Decision("link_only", f"The {role} died less than 60 full years ago")

    return Decision(
        "eligible",
        "Public domain in the USA, and every writer died over 60 years ago "
        "or was born at least 200 years ago",
    )


def _passes(person: Writer, current_year: int) -> bool:
    if person.birth_year is not None and person.birth_year + YEARS_AFTER_BIRTH <= current_year:
        return True
    return person.death_year is not None and person.death_year + YEARS_AFTER_DEATH < current_year
