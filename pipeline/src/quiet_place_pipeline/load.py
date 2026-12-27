"""Writes the catalogue to the database."""

from collections.abc import Iterable
from itertools import batched
from typing import Any, LiteralString

import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

from quiet_place_pipeline.catalogue import Book, Catalogue
from quiet_place_pipeline.genres import GENRES, OTHER

BATCH = 5_000
MAX_SHRINK = 0.05
JOB = "catalogue"

type Connection = psycopg.Connection[tuple[Any, ...]]


class CatalogueShrankError(Exception):
    """The new file has far fewer books than the last one, so it is not trusted."""


def save(database_url: str, catalogue: Catalogue, counts: dict[str, Any]) -> None:
    """Load everything in one transaction and record the run.

    If anything fails, the catalogue stays exactly as it was.
    """
    with psycopg.connect(database_url, autocommit=True) as db:
        row = db.execute(
            "insert into public.pipeline_runs (name) values (%s) returning id", [JOB]
        ).fetchone()
        assert row is not None  # noqa: S101  # insert ... returning always gives a row
        try:
            check_size(db, len(catalogue.books))
            with db.transaction():
                write(db, catalogue, counts)
        except Exception as error:
            finish(db, row[0], "failed", {"error": type(error).__name__})
            raise
        finish(db, row[0], "succeeded", counts)


def finish(db: Connection, run_id: int, status: str, counts: dict[str, Any]) -> None:
    db.execute(
        "update public.pipeline_runs set status = %s, counts = %s, finished_at = now()"
        " where id = %s",
        [status, Jsonb(counts), run_id],
    )


def check_size(db: Connection, new_total: int) -> None:
    row = db.execute("select count(*) from public.books").fetchone()
    old_total = row[0] if row else 0
    if new_total == 0 or old_total - new_total >= old_total * MAX_SHRINK > 0:
        raise CatalogueShrankError(f"{old_total} books before, {new_total} now. Nothing changed.")


def write(db: Connection, catalogue: Catalogue, counts: dict[str, Any]) -> None:
    books = catalogue.books
    upsert(db, "genres", ["id", "name"], [(g.id, g.name) for g in (*GENRES, OTHER)])
    upsert(
        db,
        "people",
        ["id", "name", "original_name", "birth_year", "death_year"],
        [(p.id, p.name, p.original_name, p.birth_year, p.death_year) for p in catalogue.people],
    )
    upsert(db, "books", BOOK_COLUMNS, map(book_row, books))
    upsert(db, "book_popularity", ["book_id", "popularity"], [(b.id, b.popularity) for b in books])
    replace_links(
        db,
        "book_people",
        ["book_id", "person_id", "role"],
        [(b.id, c.person_id, c.role) for b in books for c in b.credits],
    )
    replace_links(
        db, "book_genres", ["book_id", "genre_id"], [(b.id, g) for b in books for g in b.genres]
    )

    # Books and people that Gutenberg has removed.
    db.execute("delete from public.books where id <> all(%s)", [[b.id for b in books]])
    db.execute("delete from public.people where id <> all(%s)", [[p.id for p in catalogue.people]])
    db.execute("delete from public.genres where id <> all(%s)", [[g.id for g in (*GENRES, OTHER)]])
    db.execute(
        "insert into public.catalogue_stats (counts) values (%s)"
        " on conflict (only_row) do update set counts = excluded.counts, updated_at = now()",
        [Jsonb(counts)],
    )


BOOK_COLUMNS = [
    *("id", "title", "original_title", "language", "release_date", "rights", "summary"),
    *("summary_source", "reading_ease", "primary_genre", "host_status"),
    *("host_reason", "search_text", "search_subjects"),
]


def book_row(b: Book) -> tuple[Any, ...]:
    return (
        *(b.id, b.title, b.original_title, b.language, b.release_date, b.rights, b.summary),
        *(b.summary_source, b.reading_ease, b.genres[0], b.host_status),
        *(b.host_reason, b.search_text, b.search_subjects),
    )


def names(columns: Iterable[str], prefix: LiteralString = "") -> sql.Composed:
    return sql.SQL(", ").join(sql.SQL(prefix) + sql.Identifier(column) for column in columns)


def copy_to_temporary(db: Connection, table: str, columns: list[str], rows: Iterable[Any]) -> None:
    """Fill the temporary table "incoming". COPY is the fastest way into Postgres."""
    db.execute("drop table if exists incoming")
    db.execute(
        sql.SQL(
            "create temporary table incoming on commit drop as select {} from {} limit 0"
        ).format(names(columns), sql.Identifier("public", table))
    )
    with (
        db.cursor() as cursor,
        cursor.copy(sql.SQL("copy incoming ({}) from stdin").format(names(columns))) as copy,
    ):
        for row in rows:
            copy.write_row(row)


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


def replace_links(db: Connection, table: str, columns: list[str], rows: Iterable[Any]) -> None:
    """Make a link table match the new rows, changing only what is different."""
    copy_to_temporary(db, table, columns, rows)
    target = sql.Identifier("public", table)
    db.execute(
        sql.SQL(
            "delete from {} as old where not exists (select from incoming where ({}) = ({}))"
        ).format(target, names(columns, "incoming."), names(columns, "old."))
    )
    db.execute(
        sql.SQL("insert into {} ({}) select {} from incoming on conflict do nothing").format(
            target, names(columns), names(columns)
        )
    )
