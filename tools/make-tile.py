#!/usr/bin/env python3
"""Turn a downloaded logo into a tile that fits the site.

The education and experience rows want one shape in every slot: square, dark,
the mark centred with a little air around it. Most logos you download are none
of those -- they are wide, they sit on white, and dropped in as-is they punch a
bright hole in a dark panel.

Point this at the file you downloaded and it does the rest: drops a white or
uniform background, trims to the mark itself, scales it to fit, and sets it on
a square dark ground sampled from the mark's own colour.

    python3 tools/make-tile.py ~/Downloads/uta-logo.png uta
    python3 tools/make-tile.py ~/Downloads/mhs.svg mhs --ground '#15311f'
    python3 tools/make-tile.py ~/Downloads/frc.png frc --light

Writes img/<name>.png at 192px, matching the two logos already in img/. Then
point the row's `mark` at it in js/content.js:

    mark: "img/uta.png"

--light keeps a dark mark readable by flooding it onto a pale ground instead;
use it when the logo is dark-on-transparent and vanishes against the panel.
"""

import argparse
import colorsys
import os
import sys

try:
    from PIL import Image, ImageColor
except ImportError:
    sys.exit("This needs Pillow:  pip install --break-system-packages pillow")

SIZE = 192
PAD = 0.14          # share of the tile left as margin around the mark
NEAR = 26           # how close to the corner colour still counts as background


def drop_background(im):
    """Make a uniform background transparent, judged from the corners."""
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    opaque = [c for c in corners if c[3] > 10]
    if not opaque:
        return im                      # already cut out
    r0, g0, b0 = opaque[0][:3]
    if any(abs(c[0] - r0) > NEAR or abs(c[1] - g0) > NEAR or abs(c[2] - b0) > NEAR
           for c in opaque):
        return im                      # corners disagree: it is not a flat backdrop

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            d = max(abs(r - r0), abs(g - g0), abs(b - b0))
            if d <= NEAR:
                px[x, y] = (r, g, b, 0)
            elif d < NEAR * 2:         # feather the edge rather than stair-step it
                px[x, y] = (r, g, b, int(a * (d - NEAR) / NEAR))
    return im


def invert_ink(im):
    """Flip how light each pixel is, leaving its hue alone.

    Most logos are drawn dark-on-white, and on a dark tile the mark simply
    disappears. Inverting the whole image would drag the brand colours with it
    and turn a red mark cyan, so only lightness moves: black ink comes out
    white, a navy wordmark comes out pale blue, and a red that was already
    mid-lightness barely shifts.
    """
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            hh, ll, ss = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            nr, ng, nb = colorsys.hls_to_rgb(hh, 1 - ll, ss)
            px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return im


def average_ink(im):
    """The mark's own colour, from its opaque pixels."""
    px = im.load()
    w, h = im.size
    tot = [0, 0, 0]
    n = 0
    for y in range(0, h, max(1, h // 120)):
        for x in range(0, w, max(1, w // 120)):
            r, g, b, a = px[x, y]
            if a > 120:
                tot[0] += r
                tot[1] += g
                tot[2] += b
                n += 1
    if not n:
        return (90, 100, 120)
    return tuple(c // n for c in tot)


def ground_from(ink, light):
    """A ground the mark will read against: its own hue, taken far down."""
    if light:
        return tuple(min(255, int(c * 0.25 + 200)) for c in ink)
    base = tuple(int(c * 0.22) for c in ink)
    # never so dark it disappears into the panel, never bright enough to glare
    return tuple(max(14, min(70, c + 12)) for c in base)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("source", help="the logo file you downloaded")
    ap.add_argument("name", help="output name, e.g. uta -> img/uta.png")
    ap.add_argument("--ground", help="background colour, e.g. '#15311f'")
    ap.add_argument("--light", action="store_true",
                    help="pale ground, for a dark mark that would vanish")
    ap.add_argument("--keep-background", action="store_true",
                    help="do not try to cut the backdrop out")
    ap.add_argument("--invert-ink", action="store_true",
                    help="flip lightness, keeping hue: dark ink becomes light")
    ap.add_argument("--pad", type=float, default=PAD,
                    help="margin around the mark, as a share of the tile")
    args = ap.parse_args()

    if not os.path.exists(args.source):
        sys.exit("no such file: " + args.source)

    try:
        im = Image.open(args.source)
    except Exception as e:                                  # noqa: BLE001
        sys.exit("could not read %s (%s). SVG needs converting to PNG first."
                 % (args.source, e))

    im = im.convert("RGBA") if args.keep_background else drop_background(im)

    box = im.getbbox()
    if box:
        im = im.crop(box)

    if args.invert_ink:
        im = invert_ink(im)

    inner = int(SIZE * (1 - 2 * args.pad))
    im.thumbnail((inner, inner), Image.LANCZOS)

    if args.ground:
        ground = ImageColor.getrgb(args.ground)
    else:
        ground = ground_from(average_ink(im), args.light)

    tile = Image.new("RGBA", (SIZE, SIZE), ground + (255,))
    tile.alpha_composite(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2))

    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                       "img", args.name + ".png")
    tile.convert("RGB").save(out, "PNG", optimize=True)
    print("wrote img/%s.png  ground #%02x%02x%02x" % ((args.name,) + ground))
    print('point the row at it in js/content.js:   mark: "img/%s.png"' % args.name)


if __name__ == "__main__":
    main()
