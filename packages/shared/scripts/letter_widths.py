"""Writes src/covers/letter-widths.ts from the font files of Google Fonts.

uv run --no-project --with fonttools python scripts/letter_widths.py
"""

import re
import tempfile
from pathlib import Path
from urllib.request import Request, urlopen

from fontTools.ttLib import TTFont

FONTS = {
    "abril": "Abril+Fatface",
    "alfa": "Alfa+Slab+One",
    "almendra": "Almendra:wght@700",
    "baloo": "Baloo+2:wght@800",
    "bangers": "Bangers",
    "bodoni": "Bodoni+Moda:opsz,wght@28,700",
    "cinzel": "Cinzel:wght@600",
    "cormorant": "Cormorant+Infant:ital,wght@1,600",
    "dmSerif": "DM+Serif+Display",
    "grenze": "Grenze+Gotisch:wght@700",
    "instrument": "Instrument+Sans:wght@600",
    "josefin": "Josefin+Sans:wght@700",
    "limelight": "Limelight",
    "literata": "Literata:ital,opsz,wght@1,24,500",
    "marcellus": "Marcellus",
    "michroma": "Michroma",
    "notoSerif": "Noto+Serif:wght@600",
    "oswald": "Oswald:wght@600",
    "playfair": "Playfair+Display:ital,wght@1,700",
    "rozha": "Rozha+One",
}


def fetch(address: str) -> bytes:
    # Without a browser's name, Google sends plain TrueType files.
    request = Request(address, headers={"User-Agent": "letter-widths/1.0"})
    with urlopen(request) as answer:
        return answer.read()


def widths(family: str) -> str:
    css = fetch(f"https://fonts.googleapis.com/css2?family={family}").decode()
    address = re.findall(r"url\((.*?)\)", css)[0]
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "font.ttf"
        path.write_bytes(fetch(address))
        with TTFont(path) as font:
            letters, metrics = font.getBestCmap(), font["hmtx"].metrics
            size = font["head"].unitsPerEm
            return " ".join(
                str(round(metrics[letters[code]][0] / size * 100)) for code in range(32, 127)
            )


lines = "\n".join(f"  {name}:\n    '{widths(family)}'," for name, family in FONTS.items())
Path(__file__).parent.parent.joinpath("src/covers/letter-widths.ts").write_text(
    f"""// Made by scripts/letter_widths.py. Don't edit it by hand.

/**
 * How wide each letter is, in hundredths of the text size, for the characters
 * from space to "~" (codes 32 to 126).
 */
export const LETTER_WIDTHS = {{
{lines}
}}
""",
    encoding="utf-8",
    newline="\n",
)
