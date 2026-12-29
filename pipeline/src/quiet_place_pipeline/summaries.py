"""Decides if a description from Open Library may be shown as a summary.

Some descriptions there belong to another book: "Virginius: a tragedy" has the
story of a modern police novel. So a description must name something we know
about the book. If it doesn't, the page shows no summary.
"""

import re

from quiet_place_pipeline.clean import plain

# A text on three works or more describes a collection, not one book.
MOST_WORKS_WITH_ONE_TEXT = 2

# These start with the scan or the copy. A real description may end with such a sentence.
_ONLY_THE_SCAN = re.compile(
    r"^.{0,90}(?:volume was digitized|digitized as (?:a )?part of|digitized (?:facsimile|version)"
    r"|digitized (?:the wrong|book is different)|scanned (?:images of|while)"
    r"|scanned by the servants|copy on the internet archive|poor scanning|typos and missing text"
    r"|reproduction of a book published before|originally published prior to 1923"
    r"|selected by scholars as being|ephemera collection\.$)"
    r"|^the 18th century was a wealth of knowledge"  # an advertisement for scans
    r"|^\W*(?:\d+|[ivxlc]+)\W.{0,25}\bp\. ?; ?\d+ ?cm",
    re.IGNORECASE | re.DOTALL,
)

# "I have this book, write to me": a reader's message, and nobody's address belongs on a page.
_EMAIL_ADDRESS = re.compile(r"[\w.+-]+@[\w-]+\.\w")

# Words that say nothing about which book it is. The words that match by chance most
# often are here: librarians' words, first names, and small words of five languages.
_COMMON = """
  about account added after against albert alexander alfred along also america among andrew appear
  around arthur author avec back been before beginning being benjamin best between bibliography
  biography book both brief called came century chapter character charles classic collection come
  comment common complete condition contain content copy correspondence country course criticism
  daniel dans david description detail development different document down during each early
  edited edition editor edward eight eighteenth eine elizabeth england english ernest especially
  essay even event every example experience families family famous fiction fifty figure find first
  five follow form found four francis frank frederick from full general george geschichte give
  good government great group half hand have henry here high himself histoire historia history
  house human hundred illustrated important include index influence information interest
  interpretation into introduction james jean johann john joseph journal just karl know knowledge
  known language large last late later letter library life light like list literary literature
  little live living long look lost louis made make making manuscript many martin mary material
  matter member method michael mind modern more most much name narrative near nineteen nineteenth
  note novel number numerous object observation often only order original other over page pamphlet
  paper part particular paul people period person peter philip picture pierre place plate point
  political popular portrait pour practical preface present print printed private problem produced
  provide public published publisher question rare read reader reading real recent record
  reference regarding relate relation remain report represent research review richard right robert
  same samuel school second section select series seven seventeenth several short side since small
  social some source special specimen state stephen still stories story student studies study
  subject such system take taken tale tell text than that their them then there these they thing
  third thirty this thomas those thought thousand three through time title together translated
  travel treatise true twenty under united university upon used useful using various version very
  view volume walter well were what when where which while white whole will william with within
  without woman word work world write writer writing written wrote year young
"""
# "history", "historical" and "histories" have to be the same word.
LETTERS = 6
COMMON = {f"{word}{end}"[:LETTERS] for word in _COMMON.split() for end in ("", "s")}

# Read by hand next to their titles on 29 December 2026: every description that shares only
# a subject or only the writer's name, the riskiest of the others, and those where the scan
# has another title. With a new dump, read the weak matches again.
#
# About another book: Open Library mixed two books, or it is a newer book on the same
# subject. In some, a reprint shop invented the story.
OF_ANOTHER_BOOK = frozenset(
    [16362, 26384, 51934, 94947, 103597, 129344, 145670, 162103, 201700, 201817, 250558]
    + [625574, 832756, 913448, 1088556, 1148220, 1489041, 1527417, 1546012, 1664982, 1916810]
    + [1967155, 2342121, 2505251, 2532465, 2950120, 3150345, 4058039, 4102881, 5413632, 5953296]
    + [6605254, 6911262, 7002052, 7025683, 7203009, 7309928, 7310428, 7564842, 13093506]
    + [13129596, 15385447, 15422741, 15422927, 15692719, 15835104, 16092957, 16226170, 16778922]
    + [16782466, 17027974, 17034781, 17095373, 17270750, 17312964, 17758602, 17910001, 18067531]
    + [20195029, 20951384, 24971829, 36775664]
)
# No summary at all: messages of readers, such as "I have a copy, is it worth anything?",
# and notes of librarians about the binding or the pages of their copy.
ONLY_A_NOTE = frozenset(
    [20086, 37828, 56414, 75367, 79441, 219274, 235641, 362516, 650522, 891637, 1085680]
    + [1108685, 1128551, 1150525, 1152551, 1463243, 1505580, 1521850, 1537904, 1595170, 1617932]
    + [1619214, 2289987, 2341212, 2344859, 2373257, 2502070, 2502071, 2506840, 3420024, 4226298]
    + [4407356, 4737829, 4753490, 4753662, 4984412, 5133139, 5135834, 5156390, 5156641, 5225863]
    + [6323172, 6766435, 7026689, 7420783, 7544920, 7597333, 7648605, 7668638, 7717268, 7737559]
    + [7769583, 7781049, 10713582, 11393210, 11559573, 12922582, 13700379, 16279509, 16522853]
    + [16741990, 20105276, 33642303, 42974170, 42983645, 42994054, 43005742, 43008750, 43020440]
    + [43023427, 43125947, 43171196, 43173875, 43174320, 43174996, 43179804, 43199991, 43203596]
    + [43215504, 43222610, 43225177, 43228128, 43228722, 43233238, 43250617, 43254206, 43259804]
    + [43260946, 43263848, 43271243, 43294229, 43303568, 43307238, 43312242, 43315187, 43339048]
    + [43343386, 43346876, 43352792]
)


def key_words(text: str) -> set[str]:
    """The first letters of every word that says something about the book."""
    words = re.findall(r"[^\W\d_]{4,}", plain(text))
    return {word[:LETTERS] for word in words} - COMMON


def fits(description: str, known: str, print_year: int) -> bool:
    """If it names something we know: a word of the title, writers or subjects, or the year."""
    if _ONLY_THE_SCAN.search(description) or _EMAIL_ADDRESS.search(description):
        return False
    return bool(
        key_words(description) & key_words(known) or re.search(rf"\b{print_year}\b", description)
    )
