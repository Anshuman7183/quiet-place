"""Chooses the books from Open Library that Quiet Place lists.

1. "open_files" reads the dump and the list of open scans, and finds the scans that
   show another book than Open Library says.
2. "candidates" picks the best of the other scans for each work.
3. "problem" gives the reason to leave a work out, such as a false print year.
4. "choose" drops books we already have, and takes the ones with most points.
"""

import csv
import re
from collections import Counter
from collections.abc import Iterable, Iterator
from dataclasses import dataclass, replace
from functools import cache
from math import log2, log10
from pathlib import Path
from unicodedata import normalize

import duckdb

from quiet_place_pipeline.catalogue import (
    FIRST_OPEN_LIBRARY_ID,
    Book,
    Catalogue,
    Credit,
    Person,
    writer_year,
)
from quiet_place_pipeline.clean import plain
from quiet_place_pipeline.corrections import is_adult, removed_books, right_language
from quiet_place_pipeline.genres import ADULT, INDIAN_LANGUAGES, NOVELS, OTHER, Genre, genres_of
from quiet_place_pipeline.right_scan import is_right
from quiet_place_pipeline.summaries import (
    MOST_WORKS_WITH_ONE_TEXT,
    OF_ANOTHER_BOOK,
    ONLY_A_NOTE,
    fits,
)

# Open Library uses the three-letter codes of libraries, Gutenberg mostly the
# two-letter ones. Codes that are not here stay as they are.
# https://www.loc.gov/marc/languages/language_code.html
_CODES = """
  eng:en fre:fr ger:de spa:es ita:it lat:la rus:ru por:pt dut:nl yid:yi dan:da swe:sv pol:pl
  cze:cs kor:ko ukr:uk heb:he hun:hu jpn:ja gre:el tel:te cat:ca ara:ar chi:zh gla:gd nor:no
  tam:ta san:sa urd:ur srp:sr scc:sr arm:hy gle:ga iri:ga wel:cy hrv:hr scr:hr rum:ro kan:kn
  ice:is per:fa fin:fi hin:hi mar:mr ben:bn guj:gu mal:ml asm:as ori:or pan:pa pli:pi snd:sd
  nep:ne kas:ks bul:bg slo:sk slv:sl est:et lav:lv lit:lt tur:tr baq:eu bre:br alb:sq epo:eo
  esp:eo geo:ka mac:mk may:ms ind:id bur:my tib:bo tgl:tl mao:mi glg:gl gag:gl oci:oc cor:kw
  fri:fy fry:fy afr:af bel:be vie:vi tha:th swa:sw
"""
LANGUAGES = {pair[:3]: pair[4:] for pair in _CODES.split()}
NO_LANGUAGE = {"und", "mul", "zxx", "mis"}


@dataclass(frozen=True)
class Author:
    number: int
    name: str
    birth_year: int | None
    death_year: int | None
    years_are_guess: bool = False


@dataclass(frozen=True)
class Work:
    """One work with its best open scan."""

    number: int
    title: str
    authors: tuple[Author, ...]
    language: str
    print_year: int
    scan_id: str
    subjects: tuple[str, ...] = ()
    classes: tuple[str, ...] = ()
    description: str | None = None
    same_text: int = 1  # how many works have this description
    publishers: str = ""
    has_isbn: bool = False
    editions: int = 1
    readers: int = 0  # who saved it on Open Library
    views: int = 0  # of the scan in the last 30 days
    genres: tuple[Genre, ...] = (OTHER,)


# ---------------------------------------------------------------- reading the dump

# "ca. 1794", "13 March 1709" and "106 B.C." have a year. "19th cent." has none.
_YEAR = r"""
  case when {0} ilike '%B%C%' then -1 else 1 end
  * try_cast(coalesce(
      nullif(regexp_extract({0}, '\d{{4}}'), ''), nullif(regexp_extract({0}, '\d{{3}}'), '')
    ) as int)
"""
# "1850?", "ca. 1850", "1713 or 14" and "1718/19".
_GUESS = (
    r"\?|\bca\b|\bc\. ?\d|\b(?:circa|about|approx\w*|or|before|after|between|fl|active|century)\b"
    r"|\d{4}/\d"
)
# Scans of a set have the volume in their name: historyofengland02maca. The first
# volume, or a book in one volume, is the best one to open.
_LATER_VOLUME = r"regexp_matches(e.ocaid, '^[a-z]{5,}(0[2-9]|[1-9]\d)[a-z]{4}')"
MOST_AUTHORS = 4
# A normal scan got 1 in 38 of all its views in the last month. If it is far more,
# such as 7,634 of 9,632, a robot was there. So one month counts for 1 in 24 at most.
MOST_IN_A_MONTH = 24
_TITLE = "coalesce(w.title, c.title)"
_SUBTITLE = """
  case when w.title is null or w.title = c.title then coalesce(c.subtitle, w.subtitle)
    else w.subtitle end
"""

# Every open scan with our title and writers, and with those of the Internet Archive.
_OPEN_SCANS = f"""
with scanned as (
  select c.work_key, c.ocaid, {_TITLE} as title, {_SUBTITLE} as subtitle, s.title as scan_title,
    s.creator as scan_writers, coalesce(w.author_keys, c.author_keys) as author_keys
  from editions c
  join scans s on s.identifier = c.ocaid
  join works w on w.key = c.work_key
),
credits as (
  select l.author_keys, string_agg(a.name, '; ' order by l.place) as names
  from (
    select author_keys, unnest(keys) as key, generate_subscripts(keys, 1) as place
    from (
      select distinct author_keys, from_json(author_keys, '["varchar"]') as keys from scanned
    )
  ) l
  join authors a on a.key = l.key
  where l.place <= {MOST_AUTHORS}
  group by l.author_keys
)
select distinct s.work_key, cast(regexp_extract(s.work_key, '\\d+') as int), s.title, s.subtitle,
  coalesce(c.names, ''), s.ocaid, coalesce(s.scan_title, ''), coalesce(s.scan_writers, '')
from scanned s left join credits c on c.author_keys = s.author_keys
"""  # noqa: S608

_CANDIDATES = f"""
with records as (
  -- A record without a language gets the one of the other records, if they agree.
  select * replace (coalesce(languages, case when min(languages) over same_work
      = max(languages) over same_work then min(languages) over same_work end) as languages),
    languages is null as language_is_guessed
  from editions
  window same_work as (partition by work_key)
),
chosen as (
  select e.*, least(s.month, s.downloads // {MOST_IN_A_MONTH}) as views
  from records e
  join scans s on s.identifier = e.ocaid
  anti join wrong_scans x on x.work_key = e.work_key and x.ocaid = e.ocaid
  where e.languages is not null
  qualify row_number() over (
    partition by e.work_key
    -- Records that look wrong come last. "problem" checks them again.
    order by e.language_is_guessed, e.has_isbn, e.year % 100 = 0, {_LATER_VOLUME}, views desc,
      e.year, e.ocaid, e.key -- one scan can have two records, and each run must choose the same one
  ) = 1
),
writers as (
  select key, name, {_YEAR.format("birth_date")} as birth_year,
    {_YEAR.format("death_date")} as death_year,
    regexp_matches(concat_ws(' ', birth_date, death_date), '{_GUESS}', 'i') as years_are_guess
  from authors
),
credits as (
  select l.work_key, list(struct_pack(
      number := cast(regexp_extract(a.key, '\\d+') as int), name := a.name,
      birth_year := a.birth_year, death_year := a.death_year,
      years_are_guess := a.years_are_guess
    ) order by l.place) as authors
  from (
    select work_key, unnest(keys) as key, generate_subscripts(keys, 1) as place
    from (
      select c.work_key, from_json(coalesce(w.author_keys, c.author_keys), '["varchar"]') as keys
      from chosen c join works w on w.key = c.work_key
    )
  ) l
  join writers a on a.key = l.key
  where l.place <= {MOST_AUTHORS} and a.name is not null
  group by l.work_key
)
select cast(regexp_extract(c.work_key, '\\d+') as int) as number,
  {_TITLE} as title, {_SUBTITLE} as subtitle,
  coalesce(r.authors, []) as authors,
  from_json(c.languages, '["varchar"]')[1] as language,
  c.year, c.ocaid,
  list_concat(from_json(w.subjects, '["varchar"]'), from_json(c.subjects, '["varchar"]'))
    as subjects,
  from_json(coalesce(c.lc_classifications, w.lc_classifications), '["varchar"]') as classes,
  coalesce(w.description, c.description) as description,
  count(*) over (partition by coalesce(w.description, c.description)) as same_text,
  coalesce(c.publishers, '') as publishers, c.has_isbn,
  coalesce(n.editions, 1) as editions, coalesce(k.readers, 0) as readers, c.views,
  coalesce(c.title, '') as scan_title
from chosen c
join works w on w.key = c.work_key
left join credits r on r.work_key = c.work_key
left join edition_counts n on n.work_key = c.work_key
left join reader_counts k on k.work_key = c.work_key
order by number
"""  # noqa: S608

_LIBRARY_CLASS = re.compile(r"^([A-Z]{1,3})\s?(\d*)")


def open_files(folder: Path, scans: Path) -> duckdb.DuckDBPyConnection:
    """The dump and the list of open scans, ready for questions."""
    db = duckdb.connect()
    for name in ("editions", "works", "authors", "edition_counts", "reader_counts"):
        db.execute(f"create view {name} as from '{(folder / name).as_posix()}.parquet'")
    db.execute(
        f"create view scans as from read_csv('{scans.as_posix()}', header = true, quote = '\"',"
        " columns = {'identifier': 'varchar', 'month': 'int', 'downloads': 'int',"
        " 'title': 'varchar', 'creator': 'varchar'})"
    )
    leave_out_wrong_scans(db)
    return db


def candidates(db: duckdb.DuckDBPyConnection) -> Iterator[Work]:
    """Every work with an open scan, whether it is good or not."""
    db.execute(_CANDIDATES)
    while rows := db.fetchmany(20_000):
        for row in rows:
            number, title, subtitle, authors, language, year, scan_id = row[:7]
            subjects, classes, description, same_text, publishers, has_isbn = row[7:13]
            editions, readers, views, scan_title = row[13:]
            language = LANGUAGES.get(language) or language
            yield Work(
                number=number,
                title=clean_title(title or "", subtitle),
                authors=tuple(Author(**a) for a in authors if not _NOBODY.match(a["name"])),
                language=right_language(
                    FIRST_OPEN_LIBRARY_ID + number, scan_id, scan_title, language
                ),
                print_year=year,
                scan_id=scan_id,
                subjects=clean_subjects(subjects or ()),
                classes=tuple(
                    "".join(found.groups())
                    for name in classes or ()
                    if (found := _LIBRARY_CLASS.match(name))
                ),
                description=clean_description(description),
                same_text=same_text,
                publishers=publishers,
                has_isbn=has_isbn,
                editions=editions,
                readers=readers,
                views=views,
            )


def leave_out_wrong_scans(db: duckdb.DuckDBPyConnection) -> None:
    """Fill the table "wrong_scans" with every scan that shows another book."""
    db.execute("create table wrong_scans (work_key varchar, ocaid varchar)")
    db.execute(_OPEN_SCANS)
    wrong: list[tuple[str, str]] = []
    while rows := db.fetchmany(20_000):
        wrong += [
            (key, scan)
            for key, number, title, subtitle, writers, scan, scan_title, scan_writers in rows
            if not is_right(
                number, clean_title(title or "", subtitle), writers, scan, scan_title, scan_writers
            )
        ]
    db.execute(
        "insert into wrong_scans select unnest(?::varchar[]), unnest(?::varchar[])",
        [[key for key, _ in wrong], [scan for _, scan in wrong]],
    )


def wrong_scans(db: duckdb.DuckDBPyConnection) -> set[tuple[int, str]]:
    """The number of a work with a scan that shows another book."""
    query = "select cast(regexp_extract(work_key, '\\d+') as int), ocaid from wrong_scans"
    return set(db.execute(query).fetchall())


# ---------------------------------------------------------------- tidying

_NOBODY = re.compile(
    r"^\W*(?:various|anonymous|anon|unknown|author not identified|multiple authors|n/?a|none)?"
    r"(?: authors?)?\W*$",
    re.IGNORECASE,
)
_IN_SQUARE_BRACKETS = re.compile(r"\s*\[(?:electronic resource|microform|from old catalog)\]\.?")
_LIST_NUMBER = re.compile(r"^\d{3,5}\s+(?=[a-z])")  # "10606 chan'dammakadha"
LONGEST_TITLE = 200


def clean_title(title: str, subtitle: str | None) -> str:
    """Title and subtitle, without the marks that librarians add at the end."""
    parts = [
        _IN_SQUARE_BRACKETS.sub("", " ".join(normalize("NFC", part).split()))
        for part in (title, subtitle or "")
    ]
    main, second = (part.strip(" /:;,=").removesuffix("..").strip() for part in parts)
    main = _LIST_NUMBER.sub("", main)
    if second and plain(second) not in plain(main):
        main = f"{main}: {second}"
    if len(main) > LONGEST_TITLE:
        main = main[:LONGEST_TITLE].rsplit(" ", 1)[0] + "…"
    return main[:1].upper() + main[1:]


# Notes for librarians, not for readers.
_NO_SUBJECT = re.compile(
    r"^(?:OverDrive|Accessible book|Protected DAISY|In library|Large type books|Internet Archive"
    r"|Open Library|Long Now|New York Times|nyt:|award:|collectionID|series:|Early works to \d+"
    r"|CPJCB|CSAIP|thy)",
    re.IGNORECASE,
)
MOST_SUBJECTS = 8
LONGEST_SHORT_NAME = 4  # USA stays USA


def clean_subjects(subjects: Iterable[str]) -> tuple[str, ...]:
    """The first subjects, each one once: "Poetry." and "poetry" are the same."""
    found: dict[str, str] = {}
    for subject in subjects:
        text = " ".join(_IN_SQUARE_BRACKETS.sub("", subject).split()).strip(" .,;")
        if text.isupper() and len(text) > LONGEST_SHORT_NAME:
            text = text.title()  # "BODY, MIND & SPIRIT" comes from bookshops
        if 2 < len(text) <= 80 and not _NO_SUBJECT.match(text):
            found.setdefault(plain(text), text)
    return tuple(found.values())[:MOST_SUBJECTS]


# Below a line of dashes, volunteers list links to other editions.
_BELOW_THE_LINE = re.compile(r"\n\s*-{3,}|\(\[source\]")
_LINK = re.compile(r"\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])")
_HTML = re.compile(r"<[^>]+>")
_ABOUT_THE_SCAN = re.compile(
    r"digitized by|uploaded to|^\W*(?:\d+|[ivxlc]+)\W*(?:\d+\W*)?p\b|contact the|^contains\b"
    r"|^also (?:contained|issued)"
    r"|^(?:cover|title|spine|half)[- ]title|^includes (?:index|bibliog)|^(?:includes"
    r"|with) (?:advert|index)"
    r"|https?://|^contents\b|^bound with|^edition statement|^reprint",
    re.IGNORECASE,
)
SHORTEST_DESCRIPTION, LONGEST_DESCRIPTION = 80, 1200


def clean_description(text: str | None) -> str | None:
    """A description a reader can use, or nothing. It is only ever shortened, never written."""
    if not text:
        return None
    text = str(_BELOW_THE_LINE.split(text)[0])
    text = _HTML.sub(" ", _LINK.sub(r"\1", text)).replace("**", "").replace("&nbsp;", " ")
    text = "\n\n".join(" ".join(part.split()) for part in re.split(r"\n\s*\n", text)).strip()
    if len(text) < SHORTEST_DESCRIPTION or _ABOUT_THE_SCAN.search(text):
        return None
    if len(text) > LONGEST_DESCRIPTION:
        text = text[:LONGEST_DESCRIPTION].rsplit(" ", 1)[0] + " …"
    return text


def summary(work: Work) -> str | None:
    """The description, if it is about this book. "choose" looks at every description,
    right or wrong, so this rule never changes which books are listed.
    """
    known = " ".join([work.title, *(author.name for author in work.authors), *work.subjects])
    if (
        work.description is None
        or work.same_text > MOST_WORKS_WITH_ONE_TEXT
        or work.number in OF_ANOTHER_BOOK | ONLY_A_NOTE
        or not fits(work.description, known, work.print_year)
    ):
        return None
    return work.description


# ---------------------------------------------------------------- leaving out

YOUNGEST_WRITER = 15
_LATER_YEAR = re.compile(r"\b(1[4-9]\d\d|20[0-2]\d)\b")
# Publishers that started after 1930, so the print year must be wrong.
_NEW_PUBLISHER = re.compile(
    r"stan lee|marvel (?:comics|entertainment|worldwide)|dc comics|viz media|tokyopop"
    r"|penguin books|puffin|dover pub|createspace|nabu"
    r"|kessinger|bibliolife|bibliobazaar|forgotten books|hardpress|routledge & kegan"
    r"|routledge and k|ballantine|bantam|pocket books|independently published"
    r"|rinehart & company|sahitya akademi|national book trust|vish?alandh?ra",
    re.IGNORECASE,
)
# Letters that were lost when the record was made: "altern©♭es", "hromads £ki". The
# last lines are French words that lost an é: "ge ne rale" for "générale".
_BROKEN = re.compile(
    r"[©♭�]|[ÃÄÅ][\u0080-\u00bf]|á[\u00b8-\u00bb]|\w ?£ ?[a-z]"
    r"|\b(?:ge ne|de cret|de put|de fen|de claration|re publi|re volu|re pon|re gle|re fle"
    r"|me moire|pre s|pre c|assemble e|e tat|e galit|e glise|e dit|e cole|e v|socie te|ve rit"
    r"|ne cess|inte re|na tional|the a tre|procla m)",
    re.IGNORECASE,
)
_DOTLESS_I = "\u0131"  # only Turkish has it

_NOT_FOR_READING = re.compile(
    r"\b(?:by-?laws|price[- ]?list|trade list|catalog(?:ue|us|o|ues|s)?|katalog|verzeichnis"
    r"|annual report|(?:rapport|compte[- ]rendu|proceedings|transactions|minutes|bulletin"
    r"|memoranda) (?:of|du|de)"
    r"|proceedings|transactions|bulletin|annuaire|jahresbericht|sitzungsberichte|directory"
    r"|prospectus|circular|specifications?|voters'? list|liste des|telephone|auction|by order of"
    r"|an act|acts of|ordinances?|statutes|arrest|arr[eê]t|loix?|lettres patentes|proclamation"
    r"|time ?table|yearbook|year book|report cards?|inventory|index to|finding list|bibliograph\w+"
    r"|(?:biographical|official|social|parish|alumni) register|blue book|vital records|roster"
    r"|testimonials|exhibition|appendix|supplement(?:ary)?|broadside|dissertatio|dissertation"
    r"|thesis|inaugural|programme?)\b"
    r"|^\W*(?:letter (?:to|from)|reports?\b|correspondence$|notes$|circular|journal of the"
    r"|constitution"
    r"|untitled|scrapbook|diary$|opinion d|motion d|discours prononc|petition|memorial (?:of|to))",
    re.IGNORECASE,
)
_NOT_FOR_READING_SUBJECT = re.compile(
    r"^(?:catalogs?|.*\bcatalogs|nursery stock|directories|voting registers|by-?laws|rates"
    r"|telephone directories|timetables|price lists?|.*officials and employees)$",
    re.IGNORECASE,
)


CAME_OUT_LATER = Path(__file__).with_name("came_out_later.csv")


@cache
def came_out_later() -> frozenset[int]:
    """Works that first came out after the limit, though Open Library has an earlier year.
    They were read by hand, and the file says how we know. An old book with a wrong year
    is not on this list."""
    with CAME_OUT_LATER.open(encoding="utf-8", newline="") as file:
        return frozenset(int(row["work"]) for row in csv.DictReader(file))


def problem(work: Work) -> str | None:
    """Why a work is left out, or None."""
    year = work.print_year
    if work.number in came_out_later():
        return "first came out after the limit"
    if FIRST_OPEN_LIBRARY_ID + work.number in removed_books():
        return "may never be on the site"
    if len(work.title) < 2:
        return "no title"
    if not work.authors:
        return "no named author"
    if work.language in NO_LANGUAGE:
        return "no language"
    # Many books in Indian languages have none. "choose" files them under India and Asia.
    if not work.subjects and work.language not in INDIAN_LANGUAGES:
        return "no subject"
    # The print year. Libraries in Canada give old books on microfilm an ISBN.
    if work.has_isbn and (year == 1900 or not work.scan_id.startswith("cihm_")):
        return "has an ISBN, so it is a newer edition"
    if any(
        a.birth_year is not None and a.birth_year > year - YOUNGEST_WRITER for a in work.authors
    ):
        return "printed before the author could write"
    # "18--" became 1800: half of the books of 1800 are by people born later.
    if year % 100 == 0 and work.authors[0].birth_year is None:
        return "round year that nothing confirms"
    if _NEW_PUBLISHER.search(work.publishers) or _NEW_PUBLISHER.search(work.title):
        return "the publisher is newer than the year"
    if any(int(found) > year + 1 for found in _LATER_YEAR.findall(work.title)):
        return "the title names a later year"
    if _BROKEN.search(work.title) or (
        _DOTLESS_I in work.title and work.language not in ("tr", "ota")
    ):
        return "damaged letters in the title"
    if _NOT_FOR_READING.search(work.title) or any(
        _NOT_FOR_READING_SUBJECT.match(subject) for subject in work.subjects
    ):
        return "report, catalogue, law or list"
    return None


# ---------------------------------------------------------------- books we already have

_SECOND_TITLE = re.compile(r"[:;]|,? or,? |\(|\[")
_VOLUME = re.compile(r"[ ,.]+(?:\d+/\d+|(?:vol|volume|tome|band|part)\W*\w+)\W*$")
_NOT_A_SURNAME = {"jr", "sr", "pere", "fils", "i", "ii", "iii", "iv", "esq", "md", "sir"}
SHORTEST_START = 10


def title_words(title: str) -> tuple[str, ...]:
    """The words of the main title, without articles and signs."""
    main = _VOLUME.sub("", _SECOND_TITLE.split(plain(title))[0])
    return tuple(word for word in re.findall(r"\w+", main) if word not in {"the", "a", "an"})


def surname(name: str) -> str:
    """ "Sir Walter Scott" and "Scott, Walter" both give "scott"."""
    before_comma = plain(name).split(",")[0]
    words = [word for word in re.findall(r"\w+", before_comma) if word not in _NOT_A_SURNAME]
    return words[-1] if words else ""


class Shelf:
    """Titles by author, to see if we already have a book.

    It is the same book if the surname is the same and one title is the start of
    the other: "The Adventures of Tom Sawyer" and "The Adventures of Tom Sawyer,
    Complete". A short start, such as "Poems", must be the whole title. Names are
    often spelled in two ways, such as Tolstoy and Tolstoi. So for a title of three
    words or more, the first three letters of the surname are enough. A name in
    another alphabet, such as Достоевский, can't be compared, so there the title of
    three words must do. "Milton's Paradise Lost" is the same as "Paradise Lost".
    """

    def __init__(self) -> None:
        self._titles: set[tuple[str, tuple[str, ...]]] = set()
        self._starts: set[tuple[str, tuple[str, ...]]] = set()

    def add(self, title: str, names: Iterable[str]) -> None:
        for name in map(surname, names):
            words = _without_name(title_words(title), name)
            self._titles.update([(name, words), (name[:3] + "*", words), ("*", words)])
            self._starts.update((name, start) for start in _starts(words))

    def has(self, title: str, names: Iterable[str]) -> bool:
        for name in filter(None, map(surname, names)):
            words = _without_name(title_words(title), name)
            if (
                (name, words) in self._titles
                or (name, words) in self._starts
                or any((name, start) in self._titles for start in _starts(words))
            ):
                return True
            some_of_the_name = name[:3] + "*" if name.isascii() else "*"
            if len(words) >= 3 and (some_of_the_name, words) in self._titles:
                return True
        return False


def _without_name(words: tuple[str, ...], name: str) -> tuple[str, ...]:
    """ "Milton's Paradise Lost" without "Milton's", if there is more."""
    return words[2:] if words[:2] == (name, "s") and len(words) > 2 else words


def _starts(words: tuple[str, ...]) -> Iterator[tuple[str, ...]]:
    """Every start of a title that is long enough to say which book it is."""
    for length in range(2, len(words) + 1):
        if len(" ".join(words[:length])) >= SHORTEST_START:
            yield words[:length]


# ---------------------------------------------------------------- choosing

# What people read for pleasure, and what this library should have plenty of.
FOR_PLEASURE = frozenset(
    ["comics-and-cartoons", "drama", "poetry", "children", "horror-and-gothic", "humour"]
    + ["mystery-and-crime", "science-fiction-and-fantasy", "myths-and-folk-tales", "adventure"]
    + ["romance", "inspiration-and-self-improvement", "food-and-cooking", "sports-and-games"]
    + ["letters-and-diaries", "biography", "travel", "short-stories", "novels-and-stories"]
    + ["india-and-asia", "philosophy"]
)
_ORGANIZATION = re.compile(
    r"\b(?:societ(?:y|e)|company|co\.|inc|corporation|department|dept|association|university"
    r"|universit\w+|college|library|museum|committee|commission|board|bureau|parliament|church"
    r"|congress|institut\w*|clubs?|city|county|state|office|gallery|galleries|convention|council"
    r"|collection|sovereign|conseil|academie|gesellschaft|verein|ministere|assemblee|school"
    r"|government|army|navy|court|legislature|assembly|nurser(?:y|ies)|firm|bank|union)\b"
)
MOST_BY_ONE_AUTHOR = 60


def points(work: Work) -> float:
    """How much a reader may like this work. The numbers are explained in DECISIONS.md."""
    total = 1.5 * log10(1 + work.views)
    total += min(log2(work.editions), 4)
    total += min(work.readers, 4) * 0.5
    total += 2 * (work.description is not None)
    total += 2 * any(genre.id in FOR_PLEASURE for genre in work.genres[:2])
    total += 1.5 * (NOVELS in work.genres)
    total += 1 * (work.print_year < 1800)
    total -= 3 * bool(_ORGANIZATION.search(plain(work.authors[0].name)))
    total -= 2 * (work.genres[0] is OTHER)
    return total


def always_in(work: Work) -> bool:
    """Every usable book in an Indian language, and every comic."""
    return work.language in INDIAN_LANGUAGES or any(
        genre.id == "comics-and-cartoons" for genre in work.genres
    )


def with_genres(work: Work) -> Work:
    genres = genres_of(
        work.subjects,
        # Without a subject the language is the only sure clue, so guess no more.
        book_classes=work.classes if work.subjects else (),
        print_year=work.print_year,
        language=work.language,
    )
    return replace(work, genres=tuple(genres))


def choose(works: Iterable[Work], ours: Shelf, size: int, reasons: Counter[str]) -> list[Work]:
    """The best works, without the ones we already have. "reasons" counts what is left out."""
    good: list[Work] = []
    for work in works:
        reason = problem(work)
        if reason is None and ours.has(work.title, [author.name for author in work.authors]):
            reason = "we have it from Gutenberg, or it may never be on the site"
        if reason is None:
            good.append(with_genres(work))
        else:
            reasons[reason] += 1

    good.sort(key=lambda work: (not always_in(work), -points(work), work.number))
    chosen: list[Work] = []
    seen: set[tuple[str, str, tuple[str, ...]]] = set()
    by_author: Counter[int] = Counter()
    for work in good:
        author = work.authors[0]
        key = (surname(author.name), work.language, title_words(work.title))
        if key in seen:
            reasons["the same work twice in Open Library"] += 1
        elif by_author[author.number] == MOST_BY_ONE_AUTHOR:
            reasons["more than 60 works by one author"] += 1
        elif len(chosen) == size:
            reasons["good, but not among the best"] += 1
        else:
            seen.add(key)
            by_author[author.number] += 1
            chosen.append(work)
    return chosen


# ---------------------------------------------------------------- rows for the database


def to_catalogue(works: Iterable[Work]) -> Catalogue:
    people: dict[int, Person] = {}
    books: list[Book] = []
    for work in works:
        credits: list[Credit] = []
        for a in work.authors:
            person_id = FIRST_OPEN_LIBRARY_ID + a.number
            people[person_id] = Person(
                person_id, a.name, None, a.birth_year, a.death_year, a.years_are_guess
            )
            credits.append(Credit(person_id, "author", a.birth_year, a.death_year))
        adult = is_adult(FIRST_OPEN_LIBRARY_ID + work.number, work.subjects)
        first = work.authors[0].name
        text = summary(work)
        books.append(
            Book(
                id=FIRST_OPEN_LIBRARY_ID + work.number,
                title=work.title,
                language=work.language,
                popularity=work.views,
                genres=(ADULT,) if adult else work.genres,
                credits=tuple(dict.fromkeys(credits)),
                writers=" ".join(a.name for a in work.authors),
                subjects=work.subjects,
                summary=text,
                summary_source="open_library" if text else None,
                writer_year=writer_year(credits),
                author_key=first if "," in first else f"{surname(first)} {first}",
                is_adult=adult,
                scan_id=work.scan_id,
                print_year=work.print_year,
            )
        )
    return Catalogue(books, list(people.values()), FIRST_OPEN_LIBRARY_ID)


def without_summary(works: Iterable[Work]) -> Iterator[tuple[int, str | None]]:
    """Every book whose description may not be shown, with its subjects to show instead."""
    for work in works:
        if work.description and summary(work) is None:
            yield FIRST_OPEN_LIBRARY_ID + work.number, "; ".join(work.subjects) or None
