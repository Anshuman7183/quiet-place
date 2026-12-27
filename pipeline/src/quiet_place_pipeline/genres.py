"""Sorts books into reader-friendly genres with plain rules.

How it works:
1. A book is fiction if its shelves or subjects say so.
2. It gets every genre below with a matching shelf, subject or library class.
   Genres marked "fiction" only take fiction, and "fact" only takes the rest.
3. Its main genre is the first match in the list, so order matters: the more
   telling a genre is, the higher it stands. Magazines are the one exception.
4. If nothing matches, the book goes to "Other".
"""

import re
from collections.abc import Collection
from dataclasses import dataclass
from typing import Literal


def words(pattern: str) -> re.Pattern[str]:
    return re.compile(rf"\b(?:{pattern})\b", re.IGNORECASE)


NOTHING = re.compile(r"(?!)")


@dataclass(frozen=True)
class Genre:
    id: str
    name: str
    kind: Literal["fiction", "fact", "any"]
    # Gutenberg's shelves. Its main ones start with "Category: ", left out here.
    shelves: frozenset[str] = frozenset()
    # Words to find in the library subjects.
    subjects: re.Pattern[str] = NOTHING
    # The start of a Library of Congress class, such as "QL" for zoology.
    classes: tuple[str, ...] = ()
    # Everyday words that readers type, but library subjects don't use.
    also_called: str = ""


OTHER = Genre("other", "Other", "any")

GENRES: tuple[Genre, ...] = (
    # The form of the writing says most, so plays and poems come first.
    Genre(
        "drama",
        "Drama",
        "any",
        frozenset(
            {"Plays/Films/Dramas", "One Act Plays", "Opera", "FR Théâtre", "DE Drama"}
            | {"IT Teatro in prosa", "IT Teatro in versi"}
        ),
        words("drama|plays|tragedies|comedies|librettos"),
        also_called="plays theatre",
    ),
    Genre(
        "poetry",
        "Poetry",
        "any",
        frozenset({"Poetry", "FR Poésie", "DE Lyrik", "IT Poesia", "PT Poesia"}),
        words("poetry|poems|sonnets|ballads"),
        also_called="poems verse",
    ),
    Genre(
        "children",
        "Children",
        "any",
        frozenset(
            {"Children & Young Adult Reading", "Children's Literature", "Children's Fiction"}
            | {"Children's Book Series", "Children's Picture Books", "Children's History"}
            | {"Children's Instructional Books", "Children's Anthologies", "School Stories"}
            | {"Children's Myths, Fairy Tales, etc.", "Harper's Young People", "The Nursery"}
            | {"FR Jeunesse", "DE Kinderbuch", "The Girls Own Paper"}
        ),
        words("juvenile (?:fiction|literature|poetry|drama)|children's (?:stories|literature)"),
        also_called="kids childrens books",
    ),
    # Kinds of story.
    Genre(
        "horror-and-gothic",
        "Horror and Gothic",
        "fiction",
        frozenset({"Horror", "Gothic Fiction"}),
        words(
            "horror (?:tales|stories|fiction)|gothic fiction|ghost stories|ghosts|vampires"
            "|occult fiction|paranormal fiction|haunted houses|supernatural|monsters|werewolves"
        ),
        also_called="scary ghost stories",
    ),
    Genre(
        "mystery-and-crime",
        "Mystery and Crime",
        "fiction",
        frozenset({"Crime, Thrillers and Mystery", "Detective Fiction"}),
        words("detective and mystery stories|mystery fiction|detectives|murder|spy stories"),
        also_called="detective stories",
    ),
    Genre(
        "science-fiction-and-fantasy",
        "Science Fiction and Fantasy",
        "fiction",
        frozenset(
            {"Science-Fiction & Fantasy", "Science Fiction", "Fantasy", "Astounding Stories"}
            | {"Precursors of Science Fiction", "Science Fiction by Women", "FR Science fiction"}
        ),
        words("science fiction|fantasy fiction|time travel|utopias|human-alien encounters"),
        also_called="sci-fi scifi",
    ),
    Genre(
        "myths-and-folk-tales",
        "Myths and Folk Tales",
        "any",
        frozenset({"Mythology, Legends & Folklore", "Folklore"}),
        words("fairy tales|folk tales|folklore|legends|mythology|fables"),
        ("GR",),
        also_called="fairy tales legends",
    ),
    Genre(
        "adventure",
        "Adventure",
        "fiction",
        frozenset({"Adventure", "Western", "Pirates, Buccaneers, Corsairs, etc."}),
        words(
            "adventure stories|adventure and adventurers|western stories|sea stories"
            "|war stories|pirates|voyages, imaginary"
        ),
    ),
    Genre(
        "romance",
        "Romance",
        "fiction",
        frozenset({"Romance"}),
        words("love stories|romance fiction|courtship"),
        also_called="love stories",
    ),
    # Subjects of fact.
    Genre(
        "india-and-asia",
        "India and Asia",
        "any",
        frozenset({"India"}),
        words(
            "India|Indic|Hindu\\w*|Buddh\\w+|Sanskrit|Bengali|Hindi|Urdu|Tamil|Upanishads|Vedas"
            "|Bhagavadg[iī]t[aā]|Mah[aā]bh[aā]rata|R[aā]m[aā]ya[nṇ]a|Tagore|Sikh\\w*|Jain\\w*"
            "|China(?! painting)|Chinese|Confuci\\w+|Tao\\w*|Japan|Japanese|Korea\\w*|Tibet\\w*"
            "|Asia|Philippines|Philippine|Burma|Sri Lanka|Ceylon|Siam|Thailand|Malay\\w*"
            "|Indonesia\\w*|Java|Vietnam|Mongol\\w*|Nepal|Pakistan|Kashmir|Afghanistan"
        ),
        ("PK",),
    ),
    Genre(
        "religion",
        "Religion",
        "fact",
        frozenset(
            {"Religion/Spirituality", "Christianity", "Latter Day Saints", "Judaism"}
            | {"The American Missionary", "Bahá'í Faith"}
        ),
        words("Bible|sermons|theology|Christian life|Christianity|missions|prayers"),
        ("BL", "BM", "BP", "BQ", "BR", "BS", "BT", "BV", "BX"),
    ),
    Genre(
        "philosophy",
        "Philosophy",
        "fact",
        frozenset(
            {"Philosophy & Ethics", "Philosophy", "Psychiatry/Psychology", "Psychology"}
            | {"FR Philosophie, Religion et Morale"}
        ),
        words("philosophy|ethics|logic|metaphysics|psychology"),
        ("B", "BC", "BD", "BF", "BH", "BJ"),
    ),
    Genre(
        "travel",
        "Travel",
        "fact",
        frozenset(
            {"Travel Writing", "Travel", "FR Voyages et pays", "IT Viaggi"}
            | {"De Aarde en haar Volken"}
        ),
        words("description and travel|voyages and travels|discovery and exploration|guidebooks"),
        ("G",),
    ),
    Genre(
        "biography",
        "Biography",
        "fact",
        frozenset(
            {"Biographies", "PT Biografia"}
            | {"FR Biographie, Mémoires, Journal intime, Correspondance"}
        ),
        words("biography|autobiography|diaries|correspondence|personal narratives"),
        ("CT",),
    ),
    Genre(
        "arts-and-music",
        "Arts and Music",
        "fact",
        frozenset(
            {"Art", "Architecture", "Music", "Fashion", "Crafts", "Masterpieces in Colour"}
            | {"FR Illustrateurs"}
        ),
        words("art|painting|painters|sculpture|architecture|music|musicians|drawing"),
        ("M", "ML", "MT", "N", "NA", "NB", "NC", "ND", "NE", "NK", "NX", "TR"),
    ),
    Genre(
        "science-and-nature",
        "Science and Nature",
        "fact",
        frozenset(
            {"Nature/Gardening/Animals", "Science - Biology", "Health & Medicine", "Mathematics"}
            | {"Science - Earth/Agricultural/Farming", "Engineering & Technology", "Technology"}
            | {"Science - Physics", "Science - Chemistry/Biochemistry", "Environmental Issues"}
            | {"Research Methods/Statistics/Information Sys", "Drugs/Alcohol/Pharmacology"}
            | {"Animal", "Biology", "Physics", "Astronomy", "Scientific American", "Medicine"}
            | {"FR Sciences et Techniques"}
        ),
        words("natural history|botany|birds|geology|astronomy|physics|chemistry|mathematics"),
        ("Q", "R", "S", "TA", "TC", "TD", "TE", "TF", "TG", "TH", "TJ", "TK", "TL", "TN", "TP"),
    ),
    Genre(
        "history",
        "History",
        "fact",
        frozenset(
            {"History - Modern (1750+)", "History - American", "History - European"}
            | {"History - Other", "History - Warfare", "History - British", "History - Religious"}
            | {"History - Early Modern (c. 1450-1750)", "History - Ancient", "History - Royalty"}
            | {"History - Medieval/Middle Ages", "History - Schools & Universities"}
            | {"Archaeology & Anthropology", "World War I", "World War II", "US Civil War"}
            | {"FR Histoire", "IT Storia", "PT História", "Classical Antiquity"}
        ),
        words("history|antiquities|campaigns|civilization"),
        ("C", "D", "E", "F"),
    ),
    Genre(
        "society-and-everyday-life",
        "Society and Everyday Life",
        "fact",
        frozenset(
            {"Politics", "Sociology", "Law & Criminology", "Economics", "Business/Management"}
            | {"Teaching & Education", "Gender & Sexuality Studies", "How To ...", "Nutrition"}
            | {"Parenthood & Family Relations", "Cooking & Drinking", "Sports/Hobbies"}
            | {"Old Age & the Elderly", "Sexuality & Erotica", "Cookbooks and Cooking"}
            | {"Slavery", "FR Politique", "FR Peuples et Sociétés", "PT Política e Sociedade"}
            | {"Crime, Thrillers and Mystery", "Crime Nonfiction"}
        ),
        words("politics and government|social conditions|education|economics|cooking|law"),
        ("GT", "GV", "H", "J", "K", "L", "T", "U", "V"),
    ),
    Genre(
        "essays-and-magazines",
        "Essays and Magazines",
        "fact",
        frozenset(
            {"Essays, Letters & Speeches", "Journals", "Journalism/Media/Writing", "Punch"}
            | {"Notes and Queries", "Punchinello", "L'Illustration", "Humour"}
            | {"Language & Communication", "Encyclopedias/Dictionaries/Reference"}
            | {"Reports & Conference Proceedings", "Literature - Other"}
        ),
        words(
            "essays|periodicals|speeches|wit and humor|history and criticism|dictionaries"
            "|literature|language|bibliography|quotations"
        ),
        ("AC", "AE", "AG", "AP", "AY", "PC", "PE", "Z"),
    ),
    # Wide groups come last, so they are the main genre only when nothing
    # above says more.
    Genre(
        "classics",
        "Classics",
        "any",
        frozenset({"Classics of Literature", "Harvard Classics", "Best Books Ever Listings"}),
    ),
    Genre("novels-and-stories", "Novels and Stories", "fiction"),
)

ESSAYS = next(genre for genre in GENRES if genre.id == "essays-and-magazines")
MAGAZINE = words("periodicals")

FICTION_SHELVES = frozenset(
    {"Novels", "Short Stories", "Historical Novels", "Science-Fiction & Fantasy"}
    | {"Science Fiction", "Historical Fiction", "Children's Fiction", "DE Prosa"}
    | {"IT Romanzi", "IT Racconti", "IT Romanzi storici", "FR Nouvelles", "FR Contes"}
    | {"PT Romance", "PT Contos", "Bestsellers, American, 1895-1923"}
)
FICTION_SUBJECTS = words("fiction|stories|novels|tales")
# Books about fiction are not fiction.
ABOUT_WRITING = words("history and criticism|authorship|technique|bibliography")


def _in_class(book_class: str, wanted: str) -> bool:
    """ "D" covers D, DA and D501. "BL" covers BL only, and "B" only B itself."""
    if len(wanted) == 1 and wanted not in "BGN":
        return book_class.startswith(wanted)
    return re.sub(r"[\d.]", "", book_class) == wanted


def genres_of(
    shelves: Collection[str], subjects: Collection[str], classes: Collection[str]
) -> list[Genre]:
    """Every genre of a book. The first one is its main genre."""
    shelf_names = {shelf.removeprefix("Category: ") for shelf in shelves}
    topics = [subject for subject in subjects if not ABOUT_WRITING.search(subject)]
    is_fiction = bool(shelf_names & FICTION_SHELVES) or any(
        FICTION_SUBJECTS.search(topic) for topic in topics
    )

    found: list[Genre] = []
    for genre in GENRES:
        if genre.kind == ("fact" if is_fiction else "fiction"):
            continue
        if (
            shelf_names & genre.shelves
            or any(genre.subjects.search(topic) for topic in topics)
            or any(_in_class(name, wanted) for name in classes for wanted in genre.classes)
            or (genre.id == "novels-and-stories")
        ):
            found.append(genre)

    # A magazine is a magazine first, even when it prints plays or poems.
    if any(MAGAZINE.search(topic) for topic in topics) or "AP" in classes:
        found = [ESSAYS, *(genre for genre in found if genre is not ESSAYS)]
    # Library class P is language and literature. With no better clue, a book
    # there that is not fiction is writing about writing.
    if not found and any(name.startswith("P") for name in classes):
        found = [ESSAYS]
    return found or [OTHER]
