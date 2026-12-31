"""Checks that a quote stands word for word in the book."""

SHORTEST = 12  # letters and signs. Shorter ones prove nothing.
LONGEST = 400
# The model may write straight quotation marks and dashes. The words must be equal.
SAME = str.maketrans(
    {"‘": "'", "’": "'", "“": '"', "”": '"', "—": "-", "–": "-", "\u00a0": " "}
)


def _plain(text: str) -> tuple[str, list[int]]:
    """The text with single spaces, and where each of its letters stood before."""
    letters: list[str] = []
    places: list[int] = []
    for place, letter in enumerate(text.translate(SAME)):
        if letter.isspace():
            if not letters or letters[-1] == " ":
                continue
            letter = " "
        letters.append(letter)
        places.append(place)
    return "".join(letters), places


def find_quote(quote: str, block: str) -> str | None:
    """The quote as the book writes it, or None if the block doesn't have it."""
    wanted = _plain(quote)[0].strip(" \"'")
    if not SHORTEST <= len(wanted) <= LONGEST:
        return None
    text, places = _plain(block)
    start = text.find(wanted)
    while start >= 0:
        end = start + len(wanted)
        before = text[start - 1] if start > 0 else " "
        after = text[end] if end < len(text) else " "
        # Whole words only: "he art of it" is not a quote from "the art of it".
        if not before.isalnum() and not after.isalnum():
            return block[places[start] : places[end - 1] + 1]
        start = text.find(wanted, start + 1)
    return None
