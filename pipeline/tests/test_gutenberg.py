from quiet_place_pipeline.gutenberg import parse_record

# Shortened from Gutenberg's real record for book 7164.
RECORD = b"""<?xml version="1.0" encoding="utf-8"?>
<rdf:RDF xmlns:pgterms="http://www.gutenberg.org/2009/pgterms/"
  xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcam="http://purl.org/dc/dcam/"
  xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"
  xmlns:marcrel="http://id.loc.gov/vocabulary/relators/">
  <pgterms:ebook rdf:about="ebooks/7164">
    <dcterms:issued>2004-12-01</dcterms:issued>
    <dcterms:rights>Public domain in the USA.</dcterms:rights>
    <pgterms:downloads>5658</pgterms:downloads>
    <dcterms:creator>
      <pgterms:agent rdf:about="2009/agents/942">
        <pgterms:name>Tagore, Rabindranath</pgterms:name>
        <pgterms:birthdate>1861</pgterms:birthdate>
        <pgterms:deathdate>1941</pgterms:deathdate>
      </pgterms:agent>
    </dcterms:creator>
    <marcrel:aui>
      <pgterms:agent rdf:about="2009/agents/1719">
        <pgterms:name>Yeats, W. B. (William Butler)</pgterms:name>
      </pgterms:agent>
    </marcrel:aui>
    <dcterms:title>Gitanjali</dcterms:title>
    <pgterms:marc908>Reading ease score: 85.8 (6th grade). Easy to read.</pgterms:marc908>
    <dcterms:language><rdf:Description><rdf:value>en</rdf:value></rdf:Description>
    </dcterms:language>
    <dcterms:subject><rdf:Description>
      <dcam:memberOf rdf:resource="http://purl.org/dc/terms/LCSH"/>
      <rdf:value>Indic poetry -- Translations into English</rdf:value>
    </rdf:Description></dcterms:subject>
    <dcterms:subject><rdf:Description>
      <dcam:memberOf rdf:resource="http://purl.org/dc/terms/LCC"/>
      <rdf:value>PK</rdf:value>
    </rdf:Description></dcterms:subject>
    <dcterms:type><rdf:Description><rdf:value>Text</rdf:value></rdf:Description></dcterms:type>
    <pgterms:bookshelf><rdf:Description>
      <rdf:value>Category: Poetry</rdf:value>
    </rdf:Description></pgterms:bookshelf>
  </pgterms:ebook>
</rdf:RDF>"""


def test_reads_every_field_of_a_record() -> None:
    book = parse_record(RECORD)
    assert book is not None
    assert (book.id, book.type, book.title) == (7164, "Text", "Gitanjali")
    assert (book.release_date, book.downloads) == ("2004-12-01", 5658)
    assert book.rights == "Public domain in the USA."
    assert book.languages == ["en"]
    assert book.subjects == ["Indic poetry -- Translations into English"]
    assert book.library_classes == ["PK"]
    assert book.bookshelves == ["Category: Poetry"]
    assert book.reading_ease == "Reading ease score: 85.8 (6th grade). Easy to read."
    assert book.summary is None


def test_reads_people_with_roles_and_missing_years() -> None:
    book = parse_record(RECORD)
    assert book is not None
    author, introduction = book.people
    assert (author.id, author.role, author.birth_year, author.death_year) == (
        942,
        "creator",
        1861,
        1941,
    )
    assert (introduction.role, introduction.death_year) == ("aui", None)


def test_a_file_without_a_book_is_skipped() -> None:
    assert parse_record(b"<empty/>") is None
