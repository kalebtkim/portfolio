#!/usr/bin/env python3
"""Square monogram tiles for the education and experience rows.

These are stand-ins, not anyone's real logo. They are drawn here so the
section has something square, dark and consistent in every slot, and so a
missing file never leaves a hole in the layout. To use a real logo, drop the
file into img/ and point the row's `mark` at it in js/content.js; nothing else
needs to change.

Each tile is a flat square with a short monogram. Dark, saturated grounds
only: a tile that is mostly white punches a hole in a dark panel.

    python3 tools/make-marks.py
"""

import os

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "img")

# name, ground, ink, monogram, point size
TILES = [
    ("mhs",     "#15311f", "#e8f0ea", "MHS", 23),
    ("uta",     "#14325c", "#dce8f7", "UTA", 23),
    ("utd",     "#5a3410", "#f6e4cf", "UTD", 23),
    ("ncesse",  "#1b2742", "#dfe6f5", "NC",  27),
    ("frc",     "#4a1420", "#f6dde2", "3676", 19),
    ("avr",     "#23303a", "#dfe9ef", "AVR", 23),
    ("rjc",     "#2e2142", "#e7defa", "RJ",  27),
]

TEMPLATE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <title>{name}</title>
  <rect width="64" height="64" rx="4" fill="{ground}"/>
  <text x="32" y="32" fill="{ink}" font-family="Inter, Helvetica Neue, Arial, sans-serif"
        font-size="{size}" font-weight="500" letter-spacing="0.5"
        text-anchor="middle" dominant-baseline="central">{text}</text>
</svg>
"""


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, ground, ink, text, size in TILES:
        path = os.path.join(OUT, name + ".svg")
        with open(path, "w") as f:
            f.write(TEMPLATE.format(name=name, ground=ground, ink=ink,
                                    text=text, size=size))
        print("wrote", os.path.relpath(path, os.path.dirname(OUT)))


if __name__ == "__main__":
    main()
