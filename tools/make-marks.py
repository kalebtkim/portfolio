#!/usr/bin/env python3
"""The one tile that has no logo to fit.

Every other mark in img/ is a real logo, squared up by tools/make-tile.py. The
Research Journal Website Club has none, so this draws one: an article on a
page, as a masthead rule over a column of text with the last line left short
to read as the end of a paragraph. Geometric rather than lettered, so it sits
beside real logos instead of looking like a missing image.

    python3 tools/make-marks.py
"""

import os

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "img")

GROUND = "#241a33"
INK = "#cbb4f2"
ACCENT = "#9b7ddb"

RJC = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <title>Research Journal Website Club</title>
  <rect width="64" height="64" rx="4" fill="{ground}"/>
  <rect x="16.5" y="13.5" width="31" height="37" rx="2.5"
        fill="none" stroke="{ink}" stroke-width="2.2"/>
  <rect x="22" y="20" width="20" height="4.6" rx="1" fill="{accent}"/>
  <g fill="{ink}">
    <rect x="22" y="30" width="20" height="2.2" rx="1.1"/>
    <rect x="22" y="36" width="20" height="2.2" rx="1.1"/>
    <rect x="22" y="42" width="12" height="2.2" rx="1.1"/>
  </g>
</svg>
"""


def main():
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "rjc.svg")
    with open(path, "w") as f:
        f.write(RJC.format(ground=GROUND, ink=INK, accent=ACCENT))
    print("wrote img/rjc.svg")


if __name__ == "__main__":
    main()
