"""Writes the books of one source to the database.

Gutenberg's weekly job and Open Library's rare one both come through here. Each
may only add, change and delete rows with its own ids.
"""

import math
from collections import Counter
from collections.abc import Collection, Iterable, Mapping
from itertools import batched
from typing import Any, LiteralString, NamedTuple

import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

from quiet_place_pipeline.catalogue import Book, Catalogue
from quiet_place_pipeline.clean import sort_key
from quiet_place_pipeline.corrections import OTHER_CODES, Language
from quiet_place_pipeline.genres import GENRES, OTHER

BATCH = 5_000
MAX_SHRINK = 0.05
# The free plan stops at 500 MB. Later stages need some of that.
MAX_MEGABYTES = 400

type Connection = psycopg.Connection[tuple[Any, ...]]


class CatalogueShrankError(Exception):
    """The new file has far fewer books than the last one, so it is not trusted."""


class DatabaseTooBigError(Exception):
    """With these books the database would leave too little room."""


def save(database_url: str, catalogue: Catalogue, counts: dict[str, Any]) -> None:
    """Load all books of one source in one transaction and record the run.

    If anything fails, the catalogue stays exactly as it was.
    """
    with psycopg.connect(database_url, autocommit=True) as db:
        row = db.execute(
            "insert into public.pipeline_runs (name) values (%s) returning id",
            ["open library" if catalogue.first_id else "catalogue"],
        ).fetchone()
        assert row is not None  # noqa: S101  # insert ... returning always gives a row
        try:
            check_books(db, catalogue)
            with db.transaction():
                write(db, catalogue)
                check_megabytes(db)
        except Exception as error:
            finish(db, row[0], "failed", {"error": type(error).__name__})
            raise
        finish(db, row[0], "succeeded", counts)


def remove_summaries(database_url: str, books: Iterable[tuple[int, str | None]]) -> int:
    """Take the summary away from these books of Open Library, and nothing else.

    "books" has ids and subjects. It may have books we don't list. Returns the number of
    changed books. This is for a new rule about summaries: a full load would need more room.
    """
    with psycopg.connect(database_url) as db:
        db.execute("create temporary table incoming (id integer, subjects text)")
        copy_rows(db, ["id", "subjects"], books)
        # The page shows the subjects when there is no summary. The filter "Has a summary"
        # changes for exactly the same books.
        changed = db.execute("""
            with changed as (
              update public.books b
              set summary = null, summary_source = null, subjects = i.subjects
              from incoming i where b.id = i.id and b.summary_source = 'open_library'
              returning b.id
            )
            update public.book_filters f set has_summary = false
            from changed where f.book_id = changed.id
        """).rowcount
        db.execute("select public.refresh_search_tables()")
        db.execute(
            "insert into public.pipeline_runs (name, status, counts, finished_at)"
            " values ('remove summaries', 'succeeded', %s, now())",
            [Jsonb({"removed": changed})],
        )
        check_megabytes(db)
    return changed


def repair(database_url: str, changed: Catalogue, gone: Iterable[int]) -> None:
    """Replace a few books of Open Library, take a few away, and touch nothing else.

    This is for a new rule about scans or years: a full load would need more room, and it
    would also bring other books.
    """
    first, last = changed.ids
    gone = list(gone)
    if not all(first <= book_id <= last for book_id in (*gone, *(b.id for b in changed.books))):
        raise ValueError("A book has an id that belongs to the other source.")
    with psycopg.connect(database_url) as db:
        row = db.execute(
            "select count(*) from public.books where source = 'open_library'"
        ).fetchone()
        total = row[0] if row else 0
        if len(gone) >= total * MAX_SHRINK:
            raise CatalogueShrankError(f"{len(gone)} of {total} books would go. Nothing changed.")
        add(db, changed)
        db.execute("delete from public.books where id = any(%s)", [gone])
        db.execute(
            "delete from public.people p where id between %s and %s"
            " and not exists (select from public.book_people where person_id = p.id)",
            [first, last],
        )
        refresh(db)
        db.execute(
            "insert into public.pipeline_runs (name, status, counts, finished_at)"
            " values ('repair', 'succeeded', %s, now())",
            [Jsonb({"changed": len(changed.books), "removed": len(gone)})],
        )
        check_megabytes(db)


class Change(NamedTuple):
    what: str
    id: int
    title: str
    writers: str
    old: str
    new: str


def correct(
    database_url: str,
    gone: Collection[int],
    adult: Collection[int],
    languages: Mapping[int, Language],
) -> list[Change]:
    """Bring the lists in corrections.py to the database, and touch nothing else.

    A new adult book gets its mark here, and its genre from "adult-genre" right after it.

    It never makes an adult book a normal one again, because a load also finds adult books by
    their subjects. Returns what changed. A second time that is nothing.
    """
    with psycopg.connect(database_url) as db:
        rows = db.execute(
            "select b.id, b.title, coalesce(string_agg(p.name, '; ' order by p.name), ''),"
            " b.language, b.scan_id, f.is_adult"
            " from public.books b join public.book_filters f on f.book_id = b.id"
            " left join public.book_people bp on bp.book_id = b.id and bp.role = 'author'"
            " left join public.people p on p.id = bp.person_id"
            " where b.id = any(%s) or b.language = any(%s)"
            " group by b.id, f.is_adult order by b.id",
            [[*gone, *adult, *languages], list(OTHER_CODES)],
        ).fetchall()
        changes: list[Change] = []
        for book_id, title, writers, language, scan_id, is_adult in rows:
            book = (book_id, title, writers)
            if book_id in gone:
                changes.append(Change("removed", *book, "", ""))
                continue
            if book_id in adult and not is_adult:
                changes.append(Change("adult", *book, "no", "yes"))
            if language in OTHER_CODES:
                changes.append(Change("language code", *book, language, OTHER_CODES[language]))
            by_hand = languages.get(book_id)
            if by_hand and (by_hand.scan, by_hand.wrong) == (scan_id, language):
                changes.append(Change("language", *book, language, by_hand.right))

        delete_books(db, [c.id for c in changes if c.what == "removed"])
        db.execute(
            "update public.book_filters set is_adult = true where book_id = any(%s)",
            [[c.id for c in changes if c.what == "adult"]],
        )
        new_languages = [(c.id, c.new) for c in changes if c.what.startswith("language")]
        for table, key in (("books", "id"), ("book_filters", "book_id")):
            db.execute(
                sql.SQL(
                    "update {} set language = new.language"
                    " from unnest(%s::integer[], %s::text[]) as new(id, language) where {} = new.id"
                ).format(sql.Identifier("public", table), sql.Identifier(table, key)),
                [[book_id for book_id, _ in new_languages], [code for _, code in new_languages]],
            )
        refresh(db)
        db.execute(
            "insert into public.pipeline_runs (name, status, counts, finished_at)"
            " values ('corrections', 'succeeded', %s, now())",
            [Jsonb(Counter(change.what for change in changes))],
        )
        check_megabytes(db)
    return changes


def sort_again(database_url: str, catalogue: Catalogue) -> list[Change]:
    """Bring new rules for genres and uncertain years to these books, and touch nothing else.

    Returns what changed. A second time that is nothing.
    """
    with psycopg.connect(database_url) as db:
        books = {
            row[0]: row[1:]
            for row in db.execute(
                "select b.id, b.primary_genre, f.genres"
                " from public.books b join public.book_filters f on f.book_id = b.id"
                " where b.id = any(%s)",
                [[b.id for b in catalogue.books]],
            )
        }
        save_genres(db)
        moved = [
            b
            for b in catalogue.books
            if b.id in books and books[b.id] != (b.genres[0].id, genre_bits(b))
        ]
        changes = [
            Change("genre", b.id, b.title, b.writers, books[b.id][0], b.genres[0].id) for b in moved
        ]
        db.execute(
            "update public.books b set primary_genre = new.genre"
            " from unnest(%s::integer[], %s::text[]) as new(id, genre)"
            " where b.id = new.id and b.primary_genre is distinct from new.genre",
            [[b.id for b in moved], [b.genres[0].id for b in moved]],
        )
        db.execute(
            "update public.book_filters f set genres = new.genres, is_adult = new.is_adult"
            " from unnest(%s::integer[], %s::bigint[], %s::boolean[]) as new(id, genres, is_adult)"
            " where f.book_id = new.id",
            [[b.id for b in moved], [genre_bits(b) for b in moved], [b.is_adult for b in moved]],
        )
        save_search_words(db, moved)

        guesses = [p.id for p in catalogue.people if p.years_are_guess]
        changed = db.execute(
            "update public.people set years_are_guess = id = any(%s)"
            " where id = any(%s) and years_are_guess <> (id = any(%s)) returning id, name",
            [guesses, [p.id for p in catalogue.people], guesses],
        ).fetchall()
        changes += [Change("uncertain years", id_, name, "", "", "") for id_, name in changed]
        refresh(db)
        db.execute(
            "insert into public.pipeline_runs (name, status, counts, finished_at)"
            " values ('new rules', 'succeeded', %s, now())",
            [Jsonb(Counter(change.what for change in changes))],
        )
        check_megabytes(db)
    return changes


def tidy(database_url: str) -> None:
    """Six small tables are filled anew by each load, and Postgres keeps room for the old
    rows. This gives about 20 MB back. A search waits for it, but only for about a second."""
    with psycopg.connect(database_url, autocommit=True) as db:
        db.execute(
            "vacuum (full, analyze) public.common_words, public.book_kinds, public.writers,"
            " public.most_read_books, public.most_read_by_kind, public.editions"
        )


def delete_books(db: Connection, gone: list[int]) -> None:
    """Delete these books, and the people who have no other book."""
    people = db.execute(
        "select distinct person_id from public.book_people where book_id = any(%s)", [gone]
    ).fetchall()
    db.execute("delete from public.books where id = any(%s)", [gone])
    db.execute(
        "delete from public.people p where id = any(%s)"
        " and not exists (select from public.book_people where person_id = p.id)",
        [[row[0] for row in people]],
    )


def gutenberg_titles(database_url: str) -> list[tuple[str, list[str]]]:
    """Every title from Gutenberg with its writers, to find books we already have."""
    with psycopg.connect(database_url) as db:
        return db.execute(
            "select b.title, array_agg(p.name) from public.books b"
            " join public.book_people bp on bp.book_id = b.id and bp.role <> 'other'"
            " join public.people p on p.id = bp.person_id"
            " where b.source = 'gutenberg' group by b.id"
        ).fetchall()


def scan_ids(database_url: str) -> list[str]:
    with psycopg.connect(database_url) as db:
        rows = db.execute("select scan_id from public.books where scan_id is not null").fetchall()
    return [row[0] for row in rows]


def scans_we_open(database_url: str) -> dict[int, str]:
    """The scan of each book from Open Library, by its id."""
    with psycopg.connect(database_url) as db:
        rows = db.execute("select id, scan_id from public.books where source = 'open_library'")
        return dict(rows.fetchall())


def finish(db: Connection, run_id: int, status: str, counts: dict[str, Any]) -> None:
    db.execute(
        "update public.pipeline_runs set status = %s, counts = %s, finished_at = now()"
        " where id = %s",
        [status, Jsonb(counts), run_id],
    )


def check_books(db: Connection, catalogue: Catalogue) -> None:
    first, last = catalogue.ids
    if not all(first <= row.id <= last for row in (*catalogue.books, *catalogue.people)):
        raise ValueError("A book or a person has an id that belongs to the other source.")
    row = db.execute(
        "select count(*) from public.books where id between %s and %s", [first, last]
    ).fetchone()
    old_total, new_total = row[0] if row else 0, len(catalogue.books)
    if new_total == 0 or old_total - new_total >= old_total * MAX_SHRINK > 0:
        raise CatalogueShrankError(f"{old_total} books before, {new_total} now. Nothing changed.")


def check_megabytes(db: Connection) -> None:
    row = db.execute("select pg_database_size(current_database()) / 1048576").fetchone()
    if row and row[0] > MAX_MEGABYTES:
        raise DatabaseTooBigError(f"{row[0]} MB, the limit is {MAX_MEGABYTES}. Nothing changed.")


def write(db: Connection, catalogue: Catalogue) -> None:
    add(db, catalogue)
    # Books and people that this source has removed, and genres we no longer use.
    for table, rows in (("books", catalogue.books), ("people", catalogue.people)):
        db.execute(
            sql.SQL("delete from {} where id between %s and %s and id <> all(%s)").format(
                sql.Identifier("public", table)
            ),
            [*catalogue.ids, [row.id for row in rows]],
        )
    db.execute("delete from public.genres where id <> all(%s)", [[g.id for g in (*GENRES, OTHER)]])
    refresh(db)


def add(db: Connection, catalogue: Catalogue) -> None:
    """Add new books and update changed ones, with all that belongs to them."""
    books = catalogue.books
    save_genres(db)
    upsert(
        db,
        "people",
        ["id", "name", "original_name", "birth_year", "death_year", "years_are_guess"],
        [
            (p.id, p.name, p.original_name, p.birth_year, p.death_year, p.years_are_guess)
            for p in catalogue.people
        ],
    )
    upsert(db, "books", BOOK_COLUMNS, map(book_row, books))
    upsert(db, "book_filters", FILTER_COLUMNS, map(filter_row, books))
    save_search_words(db, books)
    replace_credits(db, catalogue)


def save_genres(db: Connection) -> None:
    genres = (*GENRES, OTHER)
    upsert(db, "genres", ["id", "name", "number"], [(g.id, g.name, g.number) for g in genres])


def refresh(db: Connection) -> None:
    """What is worked out from the books: small search tables, common words and totals."""
    db.execute("select public.refresh_search_tables()")
    db.execute("select public.refresh_common_words()")
    db.execute("select public.refresh_writers()")
    db.execute("select public.refresh_editions()")  # the lists after it use them
    db.execute("select public.refresh_most_read_books()")
    db.execute("select public.refresh_most_read_by_kind()")
    db.execute(SAVE_COUNTS)


BOOK_COLUMNS = [
    *("id", "title", "original_title", "language", "release_date", "rights", "summary"),
    *("summary_source", "reading_ease", "primary_genre", "host_status", "host_reason"),
    *("scan_id", "print_year", "subjects"),
]
FILTER_COLUMNS = [
    *("book_id", "genres", "popularity", "writer_year", "print_year", "reading_ease"),
    *("has_summary", "is_famous", "is_adult", "language", "title_key", "author_key"),
]


def book_row(b: Book) -> tuple[Any, ...]:
    # The subjects are shown when there is no summary. Otherwise they only take room.
    subjects = None if b.summary else "; ".join(b.subjects) or None
    return (
        *(b.id, b.title, b.original_title, b.language, b.release_date, b.rights, b.summary),
        *(b.summary_source, b.reading_ease, b.genres[0].id, b.host_status, b.host_reason),
        *(b.scan_id, b.print_year, subjects),
    )


def genre_bits(b: Book) -> int:
    return sum(1 << g.number for g in b.genres)


def filter_row(b: Book) -> tuple[Any, ...]:
    ease = None if b.reading_ease is None else math.floor(b.reading_ease)
    return (
        *(b.id, genre_bits(b), b.popularity, b.writer_year, b.print_year),
        *(ease, b.summary is not None, b.is_famous, b.is_adult, b.language),
        *(sort_key(b.title, 20), sort_key(b.author_key, 12)),
    )


def save_search_words(db: Connection, books: Iterable[Book]) -> None:
    """The word lists for searching: "A" marks title and writers, "C" marks subjects."""
    for batch in batched(books, BATCH):
        db.execute("create temporary table incoming (book_id integer, main text, other text)")
        copy_rows(
            db,
            ["book_id", "main", "other"],
            (
                (
                    b.id,
                    f"{b.title} {b.writers}",
                    " ".join([*b.subjects, *(f"{g.name} {g.also_called}" for g in b.genres)]),
                )
                for b in batch
            ),
        )
        db.execute("""
            insert into public.book_search as old
            select book_id,
              setweight(to_tsvector('english'::regconfig, public.plain(main)), 'A')
              || setweight(to_tsvector('english'::regconfig, public.plain(other)), 'C')
            from incoming
            on conflict (book_id) do update set search_words = excluded.search_words
            where old.search_words <> excluded.search_words
        """)
        drop_temporary(db)


# The totals the website shows, for both sources together.
SAVE_COUNTS = """
    with counts as (select public.search_books() -> 'counts' as by_option)
    insert into public.catalogue_stats (counts)
    select jsonb_build_object(
      'books', (select count(*) from public.books),
      'people', (select count(*) from public.people),
      'genres', by_option -> 'genres',
      'languages', by_option -> 'languages',
      'places', by_option -> 'places',
      'host_status', (
        select jsonb_object_agg(host_status, books)
        from (select host_status, count(*) as books from public.books group by 1) s
      )
    )
    from counts
    on conflict (only_row) do update set counts = excluded.counts, updated_at = now()
"""


def names(columns: Iterable[str], prefix: LiteralString = "") -> sql.Composed:
    return sql.SQL(", ").join(sql.SQL(prefix) + sql.Identifier(column) for column in columns)


def copy_rows(db: Connection, columns: list[str], rows: Iterable[Any]) -> None:
    """Fill the temporary table "incoming". COPY is the fastest way into Postgres."""
    with (
        db.cursor() as cursor,
        cursor.copy(sql.SQL("copy incoming ({}) from stdin").format(names(columns))) as copy,
    ):
        for row in rows:
            copy.write_row(row)


def copy_to_temporary(db: Connection, table: str, columns: list[str], rows: Iterable[Any]) -> None:
    """Make "incoming" look like the real table, and fill it."""
    db.execute(
        sql.SQL("create temporary table incoming as select {} from {} limit 0").format(
            names(columns), sql.Identifier("public", table)
        )
    )
    copy_rows(db, columns, rows)


def drop_temporary(db: Connection) -> None:
    """Empty it first: a dropped table keeps its disk space until the transaction ends.

    Without this, a load needed twice the room, and the limit of the free plan is close.
    """
    db.execute("truncate incoming")
    db.execute("drop table incoming")


def upsert(db: Connection, table: str, columns: list[str], rows: Iterable[Any]) -> None:
    """Add new rows and update changed ones. Rows that are the same are not touched."""
    changing = columns[1:]  # the first column is the id
    statement = sql.SQL(
        "insert into {table} as old ({columns}) select {columns} from incoming"
        " on conflict ({id}) do update set ({changing}) = row({new})"
        " where ({old}) is distinct from ({new})"
    ).format(
        table=sql.Identifier("public", table),
        id=sql.Identifier(columns[0]),
        columns=names(columns),
        changing=names(changing),
        old=names(changing, "old."),
        new=names(changing, "excluded."),
    )
    for batch in batched(rows, BATCH):
        copy_to_temporary(db, table, columns, batch)
        db.execute(statement)
        drop_temporary(db)


def replace_credits(db: Connection, catalogue: Catalogue) -> None:
    """Make book_people match these books, changing only what is different."""
    columns = ["book_id", "person_id", "role"]
    copy_to_temporary(
        db,
        "book_people",
        columns,
        [(b.id, c.person_id, c.role) for b in catalogue.books for c in b.credits],
    )
    db.execute(
        "delete from public.book_people old where book_id = any(%s) and not exists ("
        " select from incoming i"
        " where (i.book_id, i.person_id, i.role) = (old.book_id, old.person_id, old.role))",
        [[b.id for b in catalogue.books]],
    )
    db.execute(
        "insert into public.book_people (book_id, person_id, role)"
        " select book_id, person_id, role from incoming on conflict do nothing"
    )
    drop_temporary(db)
