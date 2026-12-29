from dataclasses import replace

import pytest

from quiet_place_pipeline.open_library_books import (
    Author,
    Work,
    summary,
    to_catalogue,
    without_summary,
)


def work(
    title: str, writer: str, subjects: str, year: int, description: str, number: int = 1
) -> Work:
    return Work(
        number=number,
        title=title,
        authors=(Author(1, writer, 1800, None),),
        language="en",
        print_year=year,
        scan_id="scan",
        subjects=tuple(subjects.split("; ")),
        description=description,
    )


# Real records of Open Library with a description of another book.
OTHER_BOOKS = [
    work(
        "Virginius: a tragedy in five acts.",
        "James Sheridan Knowles",
        "Drama; English drama; daughter of Virginius Virginia (Legendary character); Autographs",
        1879,
        "A new mystery for Kevin Kerney of the New Mexico State Police involves an investigation"
        " into the apparent murder of an unidentified woman whose bones Kerney found on a"
        " beautiful ranch that he just inherited.",
    ),
    work(
        "A vindication of Edmund Randolph",
        "Randolph, Edmund",
        "Politics and government; Fauchet, Joseph, baron, 1761-1834",
        1855,
        "Fifteen-year-old Violet Travilla is determined to live the Christian life by braving"
        " doubts, dangers, and fear in order to help the poor.",
    ),
    work(
        "Les deux Yougoslavies: projet pangermaniste et solution ententiste et democratique.",
        "Vladislav Fabjančić",
        "World War, 1914-1918; Territorial questions",
        1918,
        "Train robber Hainin has only one person left to kill who can connect him with the"
        " crime-- special investigator for the US Justice Department Frank Angel.",
    ),
    work(
        "Oxford sermons: preached before the University",
        "Edwin Abbott Abbott",
        "Sermons; English Sermons; Church of England",
        1879,
        "A brave squire, an earnest page, and a strong-willed princess set out, each for"
        " individual reasons, to try to slay the dragon created to carry out a witch's revenge.",
    ),
    # Open Library mixed the subjects of both books, so only the list by hand finds it.
    work(
        "Geschichte der leben-Jesu-forschung",
        "Albert Schweitzer",
        "Historicity of Jesus Christ; Biography; Chinese; Fiction",
        1913,
        "The author projects the Chinese immigration question into the future and portrays the"
        " taking of the United States, beginning with California, by the Chinese.",
        number=20951384,
    ),
]

ABOUT_THE_SCAN = [
    "This volume was digitized and made accessible online due to deterioration of the original"
    " print copy of the sermons.",
    "Digitized as part of the PALNI Collaboratively Preserving Rare Scholarship in Religiously"
    " Affiliated Libraries LSTA Grant Project. Oxford sermons.",
    "[8], 41, [1] p. ; 22 cm. Closely trimmed. Sermons from the Stockton Axson Collection.",
    "Oxford sermons\n\nThis is a reproduction of a book published before 1923.",
]

READERS_MESSAGES = [
    "I have these Oxford sermons in a good condition and would like to sell them. Please write"
    " to reader.one@example.co.uk",
    "Abbott was my great uncle. Does anyone have more of his sermons? (reader@example.com)",
]

SERMONS = replace(OTHER_BOOKS[3], description=None)


@pytest.mark.parametrize("other", OTHER_BOOKS, ids=lambda w: w.title[:20])
def test_a_description_of_another_book_is_not_shown(other: Work) -> None:
    assert summary(other) is None


@pytest.mark.parametrize("text", ABOUT_THE_SCAN)
def test_a_description_of_the_scan_is_not_shown(text: str) -> None:
    assert summary(replace(SERMONS, description=text)) is None


@pytest.mark.parametrize("text", READERS_MESSAGES)
def test_a_message_with_an_email_address_is_not_shown(text: str) -> None:
    assert summary(replace(SERMONS, description=text)) is None


def test_a_note_on_the_list_is_not_shown() -> None:
    note = replace(SERMONS, description="I have a copy of these sermons. Is it worth anything?")
    assert summary(note) == note.description
    assert summary(replace(note, number=4753490)) is None


@pytest.mark.parametrize(
    "text",
    [
        "Edwin Abbott was a schoolmaster, and these talks show his plain style.",  # the writer
        "Twelve SÉRMONS for students who are about to leave.",  # the title, with an accent
        "Talks on the duties of a churchman in the modern city.",  # a subject
        "First given in the winter of 1879 and printed at the wish of the listeners.",  # the year
    ],
)
def test_a_description_that_names_the_book_is_shown(text: str) -> None:
    book = replace(SERMONS, subjects=(*SERMONS.subjects, "Churchmen"), description=text)
    assert summary(book) == text


@pytest.mark.parametrize(
    "text",
    [
        "This is the history of an English author, with a second edition of the volume.",
        "Stories about life with other people, from books of the last century.",
        "A list of 18790 names.",  # not the year 1879
    ],
)
def test_common_words_prove_nothing(text: str) -> None:
    title = "The history of a century: a book from English life, second edition. Volume 1"
    assert summary(replace(SERMONS, title=title, subjects=("Stories",), description=text)) is None


def test_the_same_text_on_three_works_is_not_shown() -> None:
    book = replace(SERMONS, description="Sermons that were kept by the college of the town.")
    assert summary(replace(book, same_text=2)) == book.description
    assert summary(replace(book, same_text=3)) is None


def test_a_book_without_a_summary_shows_its_subjects() -> None:
    other = OTHER_BOOKS[3]
    book = to_catalogue([other]).books[0]
    assert (book.summary, book.summary_source) == (None, None)
    good = replace(other, number=2, description="Sermons for students.")
    assert list(without_summary([other, good, SERMONS])) == [
        (1_000_000_001, "Sermons; English Sermons; Church of England")
    ]
