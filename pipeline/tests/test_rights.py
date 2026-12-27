from typing import NamedTuple

import pytest

from quiet_place_pipeline.rights import PUBLIC_DOMAIN_USA, decide


class P(NamedTuple):
    role: str
    death_year: int | None
    birth_year: int | None = None
    is_named: bool = True


def status(*people: P, rights: str = PUBLIC_DOMAIN_USA, year: int = 2026) -> str:
    return decide(rights, people, year).status


def reason(*people: P, rights: str = PUBLIC_DOMAIN_USA, year: int = 2026) -> str:
    return decide(rights, people, year).reason


def test_long_dead_author_is_eligible() -> None:
    assert status(P("author", 1898)) == "eligible"


def test_dead_author_with_a_living_translator_is_link_only() -> None:
    people = P("author", 1898), P("translator", None)
    assert status(*people) == "link_only"
    assert reason(*people) == "The translator's death year is unknown"


def test_recently_dead_translator_is_link_only() -> None:
    people = P("author", 1898), P("translator", 1990)
    assert reason(*people) == "The translator died less than 60 full years ago"


def test_missing_death_year_is_link_only() -> None:
    assert reason(P("author", None)) == "The author's death year is unknown"


@pytest.mark.parametrize("rights", ["Copyrighted. Read the notice.", "", "Public domain"])
def test_book_not_marked_public_domain_is_link_only(rights: str) -> None:
    assert status(P("author", 1898), rights=rights) == "link_only"
    assert reason(P("author", 1898), rights=rights) == "Not marked as public domain in the USA"


def test_every_author_must_pass() -> None:
    assert status(P("author", 1863), P("author", 1859)) == "eligible"
    assert status(P("author", 1863), P("author", 1999)) == "link_only"
    assert status(P("author", 1863), P("author", None)) == "link_only"


def test_book_with_no_named_person_is_link_only() -> None:
    assert reason() == "No author, translator or editor is named"


def test_an_anonymous_book_is_link_only_with_its_own_reason() -> None:
    anonymous = P("author", None, is_named=False)
    assert reason(anonymous) == "Credited to Anonymous, Various or Unknown"
    assert status(anonymous, P("translator", 1850)) == "link_only"


def test_an_illustrator_alone_does_not_count_as_a_named_writer() -> None:
    assert reason(P("other", 1850)) == "No author, translator or editor is named"


def test_an_illustrator_does_not_block_a_book() -> None:
    assert status(P("author", 1898), P("other", None)) == "eligible"


def test_the_writer_of_an_introduction_must_pass_too() -> None:
    author = P("author", 1898)
    assert status(author, P("contributor", 1920)) == "eligible"
    assert reason(author, P("contributor", None)) == "The contributor's death year is unknown"
    assert (
        reason(author, P("contributor", 1970)) == "The contributor died less than 60 full years ago"
    )
    assert status(author, P("contributor", None, is_named=False)) == "link_only"


def test_a_contributor_alone_does_not_tell_us_who_wrote_the_book() -> None:
    assert reason(P("contributor", 1850)) == "No author, translator or editor is named"


def test_an_ancient_author_passes_without_a_certain_death_year() -> None:
    homer = P("author", None, birth_year=-750)
    assert status(homer) == "eligible"
    assert status(homer, P("translator", 1744)) == "eligible"


@pytest.mark.parametrize("role", ["translator", "editor", "contributor"])
def test_the_others_in_an_ancient_book_must_pass_on_their_own(role: str) -> None:
    homer = P("author", None, birth_year=-750)
    assert status(homer, P(role, 1990)) == "link_only"
    assert status(homer, P(role, None)) == "link_only"
    assert status(homer, P(role, None, birth_year=1900)) == "link_only"


@pytest.mark.parametrize(
    ("birth", "current_year", "expected"),
    [
        (1826, 2026, "eligible"),
        (1827, 2026, "link_only"),
        (1827, 2027, "eligible"),
        (None, 2026, "link_only"),
    ],
)
def test_exact_birth_year_limit(birth: int | None, current_year: int, expected: str) -> None:
    assert status(P("author", None, birth_year=birth), year=current_year) == expected


@pytest.mark.parametrize(
    ("death", "current_year", "expected"),
    [
        (1965, 2026, "eligible"),
        (1966, 2026, "link_only"),
        (1966, 2027, "eligible"),
        (1967, 2027, "link_only"),
        (-347, 2026, "eligible"),
    ],
)
def test_exact_year_limit(death: int, current_year: int, expected: str) -> None:
    assert status(P("author", death), year=current_year) == expected
