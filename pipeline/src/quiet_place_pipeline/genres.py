"""Sorts books into reader-friendly genres with plain rules.

How it works:
1. A book is fiction if its subjects or shelves say so.
2. Each genre looks for clues and gives points: 3 for a library subject (at most
   two count), 2 for a library class and 2 for a Gutenberg shelf. Genres marked
   "fiction" only take fiction, and "fact" only takes the rest.
3. A book gets every genre with a clue. The one with the most points is its main
   genre. If two are equal, the one that stands higher in the list wins.
4. The form says most: for plays, poems, comics, children's books, letters and
   diaries, a subject or a shelf counts double. A magazine is a magazine first.
5. Wide genres, such as "Classics", are the main genre only if nothing else fits.
6. If nothing matches, the book goes to "Other".

Clues come from librarians, never from the title. Gutenberg also has old shelves
filled by volunteers, such as "Opera" for War and Peace. They are not used,
because they list books that have something to do with a topic, not books about it.
"""

import re
from collections import Counter
from collections.abc import Collection
from dataclasses import dataclass
from functools import cache
from typing import Literal


def words(pattern: str) -> re.Pattern[str]:
    """These words anywhere in a subject."""
    return re.compile(rf"\b(?:{pattern})\b", re.IGNORECASE)


def topic(pattern: str) -> re.Pattern[str]:
    """A subject, or a part of it after "--", that starts with these words.

    "Art" is about art, but "Military art and science" is not.
    """
    return re.compile(rf"(?:^|-- ?)(?:{pattern})\b", re.IGNORECASE)


def classes(pattern: str) -> re.Pattern[str]:
    """Library of Congress classes, such as "QL" for zoology. The number is optional."""
    return re.compile(rf"(?:{pattern})(?![A-Z])")


NOTHING = re.compile(r"(?!)")


@dataclass(frozen=True, eq=False)
class Genre:
    # The number is stored with each book, so it must never change or be used again.
    number: int
    id: str
    name: str
    kind: Literal["fiction", "fact", "any"]
    subjects: re.Pattern[str] = NOTHING
    classes: re.Pattern[str] = NOTHING
    # Gutenberg's main shelves, without "Category: ".
    shelves: frozenset[str] = frozenset()
    # Everyday words that readers type, but library subjects don't use.
    also_called: str = ""
    is_form: bool = False
    is_wide: bool = False


OTHER = Genre(0, "other", "Other", "any")

GENRES: tuple[Genre, ...] = (
    # The form of the writing.
    Genre(
        1,
        "comics-and-cartoons",
        "Comics and Cartoons",
        "any",
        words(
            "comic books|comic strips|comics|caricatures?|cartoons|wit and humor, pictorial"
            "|humor, pictorial"
        ),
        classes(r"NC1[34]\d\d|PN67[1-9]\d"),
        also_called="comic strips cartoons caricatures",
        is_form=True,
    ),
    Genre(
        2,
        "drama",
        "Drama",
        "any",
        words(
            "drama|dramas|plays|tragedies|comedies|librettos|comedy plays|farces|pantomimes|ballets"
        ),
        shelves=frozenset({"Plays/Films/Dramas"}),
        also_called="plays theatre",
        is_form=True,
    ),
    Genre(
        3,
        "poetry",
        "Poetry",
        "any",
        words("poetry|poems|sonnets|ballads|elegies|verse"),
        shelves=frozenset({"Poetry"}),
        also_called="poems verse",
        is_form=True,
    ),
    Genre(
        4,
        "children",
        "Children",
        "any",
        words(
            "juvenile (?:fiction|literature|poetry|drama|humor)|(?:wit and humor|poetry), juvenile"
            "|children's (?:stories|literature|poetry|plays|songs)|nursery rhymes|picture books"
        ),
        classes(r"PZ(?![1-4](?:\D|$))"),  # PZ1 to PZ4 are novels for adults
        frozenset({"Children & Young Adult Reading"}),
        also_called="kids childrens books",
        is_form=True,
    ),
    # Kinds of story.
    Genre(
        5,
        "horror-and-gothic",
        "Horror and Gothic",
        "fiction",
        words(
            "horror|gothic|ghost stories|ghosts|vampires|occult fiction|paranormal fiction"
            "|haunted houses|supernatural|monsters|werewolves"
        ),
        also_called="scary ghost stories",
    ),
    Genre(
        7,
        "science-fiction-and-fantasy",
        "Science Fiction and Fantasy",
        "fiction",
        words("science fiction|fantasy|time travel|utopias|dystopias|human-alien encounters"),
        shelves=frozenset({"Science-Fiction & Fantasy"}),
        also_called="sci-fi scifi",
    ),
    Genre(
        6,
        "mystery-and-crime",
        "Mystery and Crime",
        "fiction",
        words("detective and mystery stories|mystery fiction|detectives?|murder|spy stories|crime"),
        shelves=frozenset({"Crime, Thrillers and Mystery"}),
        also_called="detective stories",
    ),
    Genre(
        8,
        "myths-and-folk-tales",
        "Myths and Folk Tales",
        "any",
        words(
            "fairy tales|folk tales|folklore|legends|mythology|mythology, \\w+|fables"
            "|(?<!\\w )tales"
        ),
        classes("GR"),
        frozenset({"Mythology, Legends & Folklore"}),
        also_called="fairy tales legends",
    ),
    Genre(
        9,
        "adventure",
        "Adventure",
        "fiction",
        words(
            "adventure stories|adventure and adventurers|western stories|sea stories|pirates"
            "|voyages, imaginary|cowboys|shipwrecks|survival"
        ),
        also_called="western sea stories",
    ),
    Genre(
        10,
        "romance",
        "Romance",
        "fiction",
        words("love stories|romance fiction|courtship"),
        shelves=frozenset({"Romance"}),
        also_called="love stories",
    ),
    Genre(
        11,
        "humour",
        "Humour",
        "any",
        words("humou?r|humorous \\w+|parodies|jokes|satire|anecdotes|american wit|english wit"),
        # The numbers between these are for epigrams, epitaphs, maxims and proverbs.
        classes(r"PN61[4-9]\d|PN62[0-3]\d|PN62(?:59|6[0-8])"),
        also_called="humor funny jokes",
    ),
    # Books of fact. The narrow ones come first.
    Genre(
        12,
        "inspiration-and-self-improvement",
        "Inspiration and Self-Improvement",
        "fact",
        topic(
            "conduct of life|success|self-culture|self-help|self-control|self-reliance|new thought"
            "|courage|optimism|happiness|contentment|character(?! sketches)|attention|habit"
            "|stoics|perseverance|personality|will$|thought and thinking|mental discipline"
            "|mental healing|inspiration(?!al)|vocational guidance|friendship|cheerfulness"
        ),
        also_called="self help motivation success",
    ),
    Genre(
        13,
        "food-and-cooking",
        "Food and Cooking",
        "fact",
        topic(
            "cook(?:ing|ery|books?)|\\w+ cook(?:ing|ery)|food|recipes|formulas, recipes|baking"
            "|confectionery|beverages|wine|liquors"
            "|gastronomy|dinners|canning|bread|tea$|coffee$|chocolate"
        ),
        classes(r"TX(?!\d)|TX[3-9]\d\d"),
        frozenset({"Cooking & Drinking"}),
        also_called="recipes cookery cookbooks",
    ),
    Genre(
        14,
        "sports-and-games",
        "Sports and Games",
        "fact",
        topic(
            "sports|games|chess|card games|cards|whist|bridge whist|hunting|fishing|fly fishing"
            "|athletics|baseball|football|cricket|golf|tennis|danc(?:e|ing)|gymnastics|amusements"
            "|puzzles|horsemanship|boxing|swimming|mountaineering|magic tricks|conjuring|scouting"
            "|camping|cycling|yachting|outdoor recreation|trapping|falconry|bodybuilders"
        ),
        classes("GV|SH|SK"),
        frozenset({"Sports/Hobbies"}),
    ),
    Genre(
        15,
        "farms-and-gardens",
        "Farms and Gardens",
        "fact",
        topic(
            "agricultur\\w+|farm\\w*|garden\\w*|horticulture|fruit\\w*|livestock|poultry|cattle"
            "|dair\\w+|soils?|forests? and forestry|crops|bee culture|bees|landscape \\w+|roses"
            "|flower gardening|vegetable\\w*|grapes|viticulture|fertilizers|domestic animals|sheep"
            "|swine|plants, cultivated|floriculture"
        ),
        classes("S|SB|SD|SF"),
        also_called="farming gardening agriculture",
    ),
    Genre(
        16,
        "health-and-medicine",
        "Health and Medicine",
        "fact",
        topic(
            "medicine|medical \\w+|(?!plant)(?:[\\w-]+ )?diseases?|\\w* ?neoplasms|cancer|tumors"
            "|therap\\w+"
            "|patholog\\w+|syphilis|malaria|fever|surg\\w+|ophthalmology|dentistry|hygiene"
            "|health|physicians|nurs(?:es?|ing)|anatomy"
            "|exercise|physical education|diet|therapeutics|pharmac\\w+|materia medica|insanity"
            "|hospitals|obstetrics|tuberculosis|epidemics|plague|cholera|smallpox|vaccination"
            "|homeopathy|alcoholism|mental illness|human physiology|physiology"
        ),
        classes("R[A-Z]?|QM|QP"),
        frozenset({"Health & Medicine", "Nutrition", "Drugs/Alcohol/Pharmacology"}),
        also_called="medical doctor",
    ),
    Genre(
        17,
        "inventions-and-machines",
        "Inventions and Machines",
        "fact",
        topic(
            "inventi\\w+|inventors|engineer\\w*|machin\\w+|engines?|electric\\w*|railroads?"
            "|aeronautics|airplanes|flight|automobiles|telegraph|telephone|radio|shipbuilding"
            "|ships|steam\\w*|bridges|mechanical \\w+|manufactures|technology|locomotives|clocks"
            "|canals|mines? and min\\w+|mining|welding|metal\\w*|industrial arts|building|tools"
            "|submarines|balloons|patents|dams|roads|textile \\w+|paper(?:making)?"
        ),
        classes("T|T[ACDEFGHJKLNPS]|VM"),
        frozenset({"Engineering & Technology"}),
        also_called="technology engineering",
    ),
    Genre(
        18,
        "business-and-money",
        "Business and Money",
        "fact",
        topic(
            "business\\w*|commerce|commercial \\w+|finance\\w*|money|banks?|economics|accounting"
            "|bookkeeping|advertising|industr(?:y|ies|ial \\w+)|labor\\w*|capital\\w*|wages"
            "|taxation|tariff|stock exchanges?|speculation|selling|salesmanship"
            "|insurance|investments|trusts|currency question|prices|economic \\w+|merchants"
            "|retail trade|debts, public|wealth|coinage|free trade|protectionism"
        ),
        classes("H[BCDEFGJ]"),
        frozenset({"Business/Management", "Economics"}),
        also_called="economics finance",
    ),
    Genre(
        20,
        "law-and-politics",
        "Law and Politics",
        "fact",
        topic(
            "politics|political \\w+|law|laws|\\w+ law|constitution\\w*|democracy|socialism"
            "|communism|anarchism|suffrage|women's rights|trials?|foreign relations|diplomacy"
            "|legislat\\w+|treaties|state, the|liberty|elections|criminal \\w+|courts|justice"
            "|police|prisons|crime|slavery|antislavery \\w+|monarchy|republics|administrative \\w+"
            "|municipal government|local government|nationalism|imperialism|assassination"
            "|civil rights|lawyers|judges|parliament|government"
        ),
        classes("J[A-Z]?|K[A-Z]*|HX"),
        frozenset({"Politics", "Law & Criminology"}),
    ),
    Genre(
        21,
        "language-and-learning",
        "Language and Learning",
        "fact",
        words(
            "(?<!in )\\w+ languages?(?! --.*texts)|languages?|grammar|dictionaries|readers"
            "|vocabular\\w+|rhetoric|spelling|education|teaching|teachers|schools|universities"
            "|colleges?|study and teaching|kindergarten|textbooks|encyclopedias|alphabet"
            "|authorship|composition and exercises|shorthand|books and reading|libraries"
        ),
        classes("L[A-JT]?|P|P[BCEFM]|AE|AG"),
        frozenset({"Teaching & Education", "Language & Communication"}),
        also_called="education grammar dictionaries school",
    ),
    Genre(
        22,
        "letters-and-diaries",
        "Letters and Diaries",
        "fact",
        words(
            "correspondence|diaries|(?:english|french|american|german|love|imaginary) ?-?letters"
        ),
        also_called="letters diary journal",
        is_form=True,
    ),
    Genre(
        23,
        "biography",
        "Biography",
        "fact",
        re.compile(
            r"\b(?:biograph(?:y|ies)|autobiograph(?:y|ies)|personal narratives|memoirs)\b"
            # A person with a birth or death year: "Johnson, Samuel, 1709-1784".
            r"|^[^,-]+, [^-]*?\b\d{3,4}\??-(?:\d{3,4})?\??$",
            re.IGNORECASE,
        ),
        classes("CT"),
        frozenset({"Biographies"}),
        also_called="lives memoirs",
    ),
    Genre(
        19,
        "war-and-military",
        "War and Military",
        "fact",
        words(
            "wars?, \\d[^-]*|world war|civil war, \\d.*|war|military|naval|army|armies|navy|navies"
            "|soldiers|campaigns|battles?|battle of|regimental histories|strategy|fortification"
            "|artillery|revolution, 1775-1783 -- \\w+|firearms"
        ),
        classes("U[A-H]?|V[A-GK]?"),
        frozenset({"History - Warfare"}),
        also_called="war army navy",
    ),
    Genre(
        24,
        "travel",
        "Travel",
        "fact",
        words(
            "description and travel|voyages and travels|voyages around the world|voyages"
            "|discovery and exploration|guidebooks|travel|travelers|explorers|arctic regions"
            "|description|exploring expeditions"
        ),
        classes(r"G(?!\w)|G\d+|GB|GC"),
        frozenset({"Travel Writing"}),
        also_called="journeys guidebooks",
    ),
    Genre(
        25,
        "religion",
        "Religion",
        "fact",
        words(
            "bible|sermons|theology|christian\\w*|church\\w*|missions|missionaries|prayers?"
            "|prayer-books|devotional \\w+|jesus christ|god|catholic(?:ism)?|saints|hymns"
            "|spiritual life"
            "|judaism|jews|islam|muslims|qur'?an|koran|mormon\\w*|latter day saints|monastic\\w*"
            "|religio\\w+|spiritualism|theosophy|reformation|popes|clergy|baptism|faith|apologetics"
            "|salvation|devil|atonement|sabbath|puritans|quakers|jesuits|methodis\\w+|baptists"
            "|presbyterian\\w*|lutheran\\w*|catechisms|gospels|psalms|mysticism|bahai faith"
        ),
        classes("B[LMPQRSTVX]"),
        frozenset({"Religion/Spirituality"}),
        also_called="faith spirituality",
    ),
    Genre(
        26,
        "philosophy",
        "Philosophy",
        "fact",
        topic(
            "philosoph\\w+|\\w+ philosophy|ethics|\\w+ ethics|logic|metaphysics|psychology"
            "|\\w+ psychology|knowledge, theory of|free will|aesthetics|soul|evolution -- phil\\w+"
            "|pragmatism|psychoanalysis|stoics|reason|truth|dreams|mind and body|consciousness"
            "|utilitarianism|materialism|idealism|emotions"
        ),
        classes("B|B[CDFH]"),
        frozenset({"Philosophy & Ethics", "Psychiatry/Psychology"}),
        also_called="ethics psychology",
    ),
    Genre(
        27,
        "arts-and-music",
        "Arts and Music",
        "fact",
        topic(
            "arts?|art objects|\\w+ art|paint\\w+|\\w+ painting|sculpture|sculptors|architect\\w*"
            "|music\\w*|composers|operas?|songs|singing|piano\\w*|violin\\w*|drawing|pen drawing"
            "|engrav\\w+|artists|decoration \\w+|decorative \\w+|furniture|pottery|porcelain"
            "|photograph\\w*|embroidery|lace \\w*|costume|theat(?:er|re)s?|act(?:ors|ing|resses)"
            "|motion pictures|color|cathedrals|church architecture|handicraft|needlework|jewelry"
            "|printing|bookbinding|illustration \\w+|interior decoration|glass|tapestry|designs?"
        ),
        classes("M[LT]?|N[A-EKX]?|TR|TT"),
        frozenset({"Art", "Architecture", "Music", "Fashion"}),
        also_called="painting architecture songs",
    ),
    Genre(
        28,
        "science-and-nature",
        "Science and Nature",
        "fact",
        topic(
            "science|sciences|natural history|botan\\w+|birds|geolog\\w+|astronom\\w+|physics"
            "|chemi\\w+|mathematics|geometry|arithmetic|algebra|calculus|zoology|biology|plants"
            "|animals?|insects|butterflies|fishes|mammals|reptiles|evolution|nature|natural \\w+"
            "|trees|flowers|wild flowers|weather|meteorology|earth\\w*|ocean|shells|paleontology"
            "|fossils|mineral\\w+|microscop\\w+|heredity|anthropology|scientists|naturalists|stars"
            "|comets|light|heat|sound|magnetism|physical geography|volcanoes|glaciers|ecology"
            "|dogs|cats|horses|ants|seashore \\w+|ferns|mushrooms|fung(?:i|us)"
            "|mycology|algae|mosses|lichens|eugenics|ornithology"
        ),
        classes("Q[ABCDEHKLR]?|G[BCEF]|TD"),
        frozenset(
            {"Nature/Gardening/Animals", "Science - Biology", "Mathematics", "Science - Physics"}
            | {"Science - Chemistry/Biochemistry", "Environmental Issues"}
        ),
        also_called="animals plants maths",
    ),
    Genre(
        29,
        "india-and-asia",
        "India and Asia",
        "any",
        words(
            "India|Indic|Hindu\\w*|Buddh\\w+|Sanskrit|Bengali?|Hindi|Urdu|Tamil|Upanishads|Vedas"
            "|Bhagavadg[iī]t[aā]|Mah[aā]bh[aā]rata|R[aā]m[aā]ya[nṇ]a|Tagore|Sikh\\w*|Jain\\w*"
            "|China(?! painting)|Chinese|Confuci\\w+|Tao\\w*|Japan|Japanese|Korea\\w*|Tibet\\w*"
            "|Asia|Philippines|Philippine|Burma|Sri Lanka|Ceylon|Siam|Thailand|Malay\\w*"
            "|Indonesia\\w*|Java|Vietnam|Mongol\\w*|Nepal|Pakistan|Kashmir|Afghanistan"
            "|Marathi|Telugu|Gujarati|Punjabi?|Panjabi?|Kannada|Malayalam|Oriya|Assamese|Pali"
        ),
        classes("DS|PK|PL"),
    ),
    Genre(
        30,
        "history",
        "History",
        "fact",
        words(
            "history(?! and criticism)|antiquities|civilization|archaeology|epitaphs"
            "|kings and rulers|genealogy|court and"
        ),
        classes(r"C[A-S]?|D[A-HJ-U]?|E|F|D\d+|E\d+|F\d+"),
        frozenset(
            {"History - Modern (1750+)", "History - American", "History - European"}
            | {"History - Other", "History - British", "History - Religious"}
            | {"History - Early Modern (c. 1450-1750)", "History - Ancient", "History - Royalty"}
            | {"History - Medieval/Middle Ages", "Archaeology & Anthropology"}
        ),
    ),
    Genre(
        31,
        "society-and-everyday-life",
        "Society and Everyday Life",
        "fact",
        words(
            "social conditions|social life and customs|social \\w+|sociology|marriage|women"
            "|family|families|etiquette|home economics|children|manners and customs|charit\\w+"
            "|poor|temperance|fashion|sex|sexual ethics|housekeeping|african americans"
            "|indians of north america|race relations|cities and towns|country life|clubs"
            "|freemasonry|secret societies|gypsies|population|emigration and immigration|servants"
            "|moral and social|vice|prostitution|divorce|motherhood|child rearing|clothing"
        ),
        classes("H|H[AMNQSTV]|G[NT]|BJ(?:1[89]|2)\\d\\d"),
        frozenset({"Sociology", "Parenthood & Family Relations", "Gender & Sexuality Studies"}),
        also_called="family manners customs",
    ),
    Genre(
        32,
        "essays-and-magazines",
        "Essays and Magazines",
        "fact",
        words(
            "essays|periodicals|speeches|orations|addresses|history and criticism|\\w+ literature"
            "|literature|bibliography|quotations|authors|newspapers|journalism|criticism"
            "|literature, \\w+|commonplace-books|almanacs|miscellanea|aphorisms \\w+"
        ),
        classes("A[CPYS]|PN|Z"),
        frozenset({"Essays, Letters & Speeches", "Journals", "Journalism/Media/Writing"}),
        also_called="essay magazine speeches criticism",
    ),
    # Wide groups.
    Genre(
        33,
        "short-stories",
        "Short Stories",
        "fiction",
        words("short stories"),
        shelves=frozenset({"Short Stories"}),
        is_wide=True,
    ),
    Genre(
        34,
        "classics",
        "Classics",
        "any",
        shelves=frozenset({"Classics of Literature"}),
        is_wide=True,
    ),
    Genre(35, "novels-and-stories", "Novels and Stories", "fiction", is_wide=True),
    # Added from the print year, not from subjects.
    Genre(
        36,
        "rare-and-early-books",
        "Rare and Early Books",
        "any",
        also_called="old antique",
        is_wide=True,
    ),
    # Never from a clue here. "is_adult" in corrections.py decides, and then it is the only one.
    Genre(37, "adult", "Adult", "any", also_called="erotic erotica"),
)

# Assamese, Bengali, Gujarati, Hindi, Kannada, Kashmiri, Malayalam, Marathi, Nepali,
# Oriya, Punjabi, Pali, Prakrit, Sanskrit, Sindhi, Tamil, Telugu, Urdu and others.
INDIAN_LANGUAGES = frozenset(
    ["as", "bn", "gu", "hi", "kn", "ks", "ml", "mr", "ne", "or", "pa", "pi", "pra", "sa", "sd"]
    + ["ta", "te", "ur", "awa", "bho", "mai", "raj"]
)

BY_ID = {genre.id: genre for genre in (*GENRES, OTHER)}
ESSAYS = BY_ID["essays-and-magazines"]
NOVELS = BY_ID["novels-and-stories"]
INDIA = BY_ID["india-and-asia"]
RARE = BY_ID["rare-and-early-books"]
ADULT = BY_ID["adult"]
# Magazines, and the collected works of an essayist, which touch every topic.
MAGAZINE = words("periodicals|newspapers|(?:english|american) prose literature")

FICTION_SHELVES = frozenset(
    {"Novels", "Short Stories", "Historical Novels", "Science-Fiction & Fantasy", "Romance"}
)
# "Operas -- Stories, plots, etc." is a guide to operas.
FICTION_SUBJECTS = words("fiction|stories(?!, plots)|novels|romances|adaptations")
FICTION_CLASSES = classes(r"PZ[1-4](?!\d)")
# Books about writing are not that writing: "English drama -- History and criticism".
ABOUT_WRITING = words(
    "history and criticism|authorship|technique|bibliography|appreciation|criticism"
    "|concordances|criticism, textual|indexes"
)
SUBJECT_POINTS, CLASS_POINTS, SHELF_POINTS = 3, 2, 2
MOST_SUBJECTS = 2


@cache
def _genres_in(subject: str) -> frozenset[Genre]:
    """The genres this subject is a clue for. Remembered, because subjects repeat a lot."""
    return frozenset(genre for genre in GENRES if genre.subjects.search(subject))


def genres_of(
    subjects: Collection[str],
    *,
    book_classes: Collection[str] = (),
    shelves: Collection[str] = (),
    print_year: int | None = None,
    language: str = "",
) -> list[Genre]:
    """Every genre of a book. The first one is its main genre."""
    shelf_names = {shelf.removeprefix("Category: ") for shelf in shelves}
    works = [subject for subject in subjects if not ABOUT_WRITING.search(subject)]
    about_writing = len(works) < len(subjects)
    is_fiction = (
        any(FICTION_SUBJECTS.search(subject) for subject in works)
        or (bool(shelf_names & FICTION_SHELVES) and not about_writing)
        # Open Library sometimes mixes two books: PZ3 and E527 is not surely a novel.
        or (
            any(FICTION_CLASSES.match(name) for name in book_classes)
            and all(name.startswith("P") for name in book_classes)
        )
    )
    clues = Counter(genre for subject in subjects for genre in _genres_in(subject))
    clues_in_works = Counter(genre for subject in works for genre in _genres_in(subject))

    points: dict[Genre, int] = {}
    for genre in GENRES:
        if genre.kind == ("fact" if is_fiction else "fiction"):
            continue
        # Only books of fact can be about writing.
        found = (clues if genre.kind == "fact" else clues_in_works)[genre]
        score = SUBJECT_POINTS * min(found, MOST_SUBJECTS)
        if not (genre.is_form and about_writing):
            score += SHELF_POINTS * bool(shelf_names & genre.shelves)
        if genre.is_form:
            score *= 2
        score += CLASS_POINTS * any(genre.classes.match(name) for name in book_classes)
        if genre is INDIA and language in INDIAN_LANGUAGES:
            score += CLASS_POINTS
        if score:
            points[genre] = score

    # sorted() keeps the order of the list for genres with equal points.
    ranked = sorted(points, key=lambda genre: (genre.is_wide, -points[genre]))
    if is_fiction:
        ranked.append(NOVELS)
    if print_year is not None and print_year < 1800:
        ranked.append(RARE)
    if any(MAGAZINE.search(subject) for subject in works) or "AP" in book_classes:
        ranked = [ESSAYS, *(genre for genre in ranked if genre is not ESSAYS)]
    # Library class P is language and literature. With no better clue, a book
    # there that is not fiction is writing about writing.
    if not ranked and any(name.startswith("P") for name in book_classes):
        ranked = [ESSAYS]
    return ranked or [OTHER]
