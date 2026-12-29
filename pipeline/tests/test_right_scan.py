import pytest

from quiet_place_pipeline.right_scan import is_right, read_by_hand, same_book


@pytest.mark.parametrize(
    ("title", "writers", "scan_title", "scan_writers"),
    [
        (
            "Yachtsman's omnibus",
            "Herbert L. Stone",
            "A treatise on international law",
            "Hall, W. E.",
        ),
        (
            "Fremmed liv",
            "Peter Lykke-Seest",
            "History of Penobscot County, Maine",
            "Williams, Chase",
        ),
        ("Tanis", "W. M. Flinders Petrie", "The store-city of Pithom", "Naville, Edouard"),
    ],
)
def test_finds_a_scan_of_another_book(
    title: str, writers: str, scan_title: str, scan_writers: str
) -> None:
    assert not same_book(title, writers, scan_title, scan_writers)


@pytest.mark.parametrize(
    ("title", "writers", "scan_title", "scan_writers"),
    [
        # A translated title, and another spelling of the writer
        ("Война и мир", "Лев Толстой", "War and peace", "Tolstoy, Leo, graf, 1828-1910"),
        ("Le notti bianche", "Dostoevskij", "White nights", "Dostoyevsky, Fyodor, 1821-1881"),
        (
            "Im Westen nichts Neues",
            "Erich Maria Remarque",
            "All quiet on the western front",
            "Remarque, E. M.",
        ),
        # The pen name on one side and the real name on the other
        ("The mill on the Floss", "George Eliot", "The mill on the Floss", "Evans, Mary Ann"),
        # A volume of a series, and a title without its subtitle
        (
            "Schillers Werke",
            "Friedrich Schiller",
            "Werke, Band 3",
            "Schiller, Friedrich, 1759-1805",
        ),
        ("The Moon: or, A story of two winters", "", "The moon", "unknown"),
        # Letters that the Archive lost
        ("Dīvān-i Ḥāfiẓ", "Ḥāfiẓ", "Dvn-i fi", "fi, 14th cent"),
        # The writer is in the title
        ("Selected poems", "William Blake", "Poems of Blake", "Yeats, W. B., ed."),
    ],
)
def test_keeps_translations_spellings_and_volumes(
    title: str, writers: str, scan_title: str, scan_writers: str
) -> None:
    assert same_book(title, writers, scan_title, scan_writers)


def test_what_a_person_decided_comes_before_the_rule() -> None:
    known = read_by_hand()
    work, scan = next(pair for pair, is_same in known.items() if pair[1] and not is_same)
    assert not is_right(work, "Roses", "Mary Grey", scan, "Roses", "Mary Grey")
    work, scan = next(pair for pair, is_same in known.items() if pair[1] and is_same)
    assert is_right(work, "Roses", "Mary Grey", scan, "Harbours", "Henry Brown")


def test_a_line_without_a_scan_is_about_every_scan_of_the_work() -> None:
    # Aristotle's "Poetics" had scans of his other books. Only two show this one.
    title, writer = "La Poetica", "Aristotle"
    assert not is_right(151515, title, writer, "metaphysicsofari00aris", "Metaphysics", writer)
    assert is_right(151515, title, writer, "aristotlepoetics00aris_0", "The poetics", writer)
