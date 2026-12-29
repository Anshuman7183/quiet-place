import pytest

from quiet_place_pipeline.right_scan import (
    id_names_another_book,
    is_right,
    read_by_hand,
    same_book,
)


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


BELLENGER = ("Bellenger's one hundred choice fables", "Bellenger, William A. [from old catalog]")
FREEMASONS = ("A compendium of freemasonry in Illinois", "Warvelle, George William, 1852- ed")
KIDNEY = ("The modern treatment of diseases of the kidney", "Dujardin-Beaumetz, Georges Octave")


@pytest.mark.parametrize(
    ("scan", "title", "writers", "differ"),
    [
        ("frausorge00sudegoog", *BELLENGER, True),
        ("historicalmusic00wealgoog", *FREEMASONS, True),
        ("tszeteenpiaomuh00jenngoog", *KIDNEY, True),
        ("harbourduties00unkngoog", *KIDNEY, True),  # "unkn" is not a writer
        # The title without little words, a book of a series, and lost letters
        ("storyofodyssey00home", "The story of the Odyssey", "Homer", False),
        ("hibbertlectures00bearuoft", "The Reformation", "Beard, Charles, 1827-1888", False),
        ("ipanrbcun00cunnrich", "The Ipané ..", "Graham, R. B.", False),
        ("frenchandenglish00unknuoft", "French and English philosophers", "", False),
        # An id has only Latin letters.
        ("karnatakajaimini0000bhar", "ಕರ್ಣಾಟಕ ಜೈಮಿನಿ ಭಾರತವು", "", False),
        # These ids are only numbers.
        ("cu31924017078720", *BELLENGER, False),
        ("bub_gb_y6IMAQAAIAAJ", *BELLENGER, False),
    ],
)
def test_compares_the_id_with_the_title_of_the_archive(
    scan: str, title: str, writers: str, differ: bool
) -> None:
    assert id_names_another_book(scan, title, writers) is differ


def test_nobody_trusts_a_scan_whose_id_and_title_differ() -> None:
    # The title fits our book, but the id says that it is a catalogue of old music.
    ours = ("A compendium of freemasonry in Illinois", "George William Warvelle")
    assert not is_right(0, *ours, "historicalmusic00wealgoog", *FREEMASONS)
    assert is_right(0, *ours, "compendiumoffree00warv", *FREEMASONS)


@pytest.mark.parametrize(
    ("work", "title", "writer", "scan", "scan_title", "scan_writers", "right"),
    [
        (1425226, "Frau Sorge", "Hermann Sudermann", "frausorge00sudegoog", *BELLENGER, True),
        (225460, *FREEMASONS, "historicalmusic00wealgoog", *FREEMASONS, False),
        (7838514, *KIDNEY, "tszeteenpiaomuh00jenngoog", *KIDNEY, False),
        # Here the pages agree with the title at the Archive, and not with the id.
        (
            *(16764791, "The mystery of John Jasper", "Harold R. Leaver"),
            *("mysteryofjohnjas00leavuoft", "My discovery of England", "Leacock, Stephen", False),
        ),
        (
            *(1793953, "The high school physics", "Alfred P. Gage", "highschoolphysic00gageuoft"),
            *("The Ontario high school chemistry", "Cornish, George A.", False),
        ),
        (
            *(6568413, "Memoirs by the Right Honourable Sir Robert Peel", "Peel, Robert Sir"),
            *("memoirsbyrightho01peel", "The life of Henry John Temple", "Ashley, Evelyn", False),
        ),
    ],
)
def test_the_first_pages_decide(
    work: int, title: str, writer: str, scan: str, scan_title: str, scan_writers: str, right: bool
) -> None:
    assert is_right(work, title, writer, scan, scan_title, scan_writers) is right
