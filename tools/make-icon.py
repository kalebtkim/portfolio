"""Isometric 3x3x3 cube with blocks carved out, emitted as SVG line art.

Run:  python3 make-icon.py ../img/favicon.svg 5

Three things make it read the way it should.

Hidden lines: faces are drawn back to front, each one filled black, so a
face nearer the eye paints over anything behind it and nothing inside
the solid shows through.

Two weights of line: an edge where the surface actually stops (the
silhouette, and the walls of every void) is drawn at the main weight. A
join between two coplanar faces is still drawn, but as a hairline, so
the block grid reads without competing with the form.

No doubled strokes: a coplanar join belongs to two faces, so it would be
drawn twice. It is emitted only by the nearer of the pair, which both
removes the duplicate and puts the line at a depth where a face in front
of it can still cover it.
"""
import os
import random
import sys

A, B, C = 0.866, 0.5, 1.0          # isometric basis

# face normal -> (corner offsets, the neighbour direction per edge)
FACES = {
    (0, 0, 1): ([(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)],
                [(0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)]),
    (1, 0, 0): ([(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)],
                [(0, 0, -1), (0, 1, 0), (0, 0, 1), (0, -1, 0)]),
    (0, 1, 0): ([(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)],
                [(0, 0, -1), (1, 0, 0), (0, 0, 1), (-1, 0, 0)]),
}


def project(x, y, z):
    return ((x - y) * A, (x + y) * B - z * C)


def build(removed, outer="1.1", inner="0.3", seam="0.22", size=64, pad=2, N=3,
          ground="#000000"):
    present = {(x, y, z)
               for x in range(N) for y in range(N) for z in range(N)
               if (x, y, z) not in removed}

    def add(p, d):
        return (p[0] + d[0], p[1] + d[1], p[2] + d[2])

    items = []                       # (depth, corners, outer_edges, inner_edges)
    for b in present:
        for n, (offs, dirs) in FACES.items():
            if add(b, n) in present:
                continue                             # covered, not a surface
            corners = [add(b, o) for o in offs]
            outs, ins = [], []
            for i, d in enumerate(dirs):
                seg = (corners[i], corners[(i + 1) % 4])
                nb = add(b, d)
                if nb in present and add(nb, n) not in present:
                    # coplanar with the neighbour: a grid line, not an edge.
                    # Only the nearer of the two faces draws it.
                    if sum(d) > 0:
                        ins.append(seg)
                else:
                    outs.append(seg)
            items.append((b[0] + b[1] + b[2], corners, outs, ins))

    items.sort(key=lambda t: t[0])                   # far faces first

    pts = [project(*p) for _, c, _, _ in items for p in c]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    lo_x, hi_x, lo_y, hi_y = min(xs), max(xs), min(ys), max(ys)
    k = (size - 2 * pad) / max(hi_x - lo_x, hi_y - lo_y)
    ox = pad + ((size - 2 * pad) - (hi_x - lo_x) * k) / 2 - lo_x * k
    oy = pad + ((size - 2 * pad) - (hi_y - lo_y) * k) / 2 - lo_y * k

    def put(p):
        sx, sy = project(*p)
        return "%.2f %.2f" % (sx * k + ox, sy * k + oy)

    def path(seg):
        return '    <path d="M%s L%s"/>' % (put(seg[0]), put(seg[1]))

    # One depth layer at a time: fills, then that layer's hairlines, then
    # its solid edges. Inside a layer no fill can nibble a line beside it,
    # and the next layer still covers everything behind. The fills carry a
    # hairline black stroke of their own, which closes the antialiased
    # sliver that otherwise lets a hidden line glimmer through.
    out, i = [], 0
    while i < len(items):
        j = i
        while j < len(items) and items[j][0] == items[i][0]:
            j += 1
        layer = items[i:j]
        for _, corners, _, _ in layer:
            out.append('    <polygon points="%s" fill="#000000"'
                       ' stroke="#000000" stroke-width="%s"/>'
                       % (" ".join(put(p).replace(" ", ",") for p in corners), seam))
        thin = [path(s) for _, _, _, ins in layer for s in ins]
        if thin:
            out.append('    <g stroke-width="%s" stroke-opacity="0.45">' % inner)
            out.extend("  " + t for t in thin)
            out.append('    </g>')
        out.extend(path(s) for _, _, outs, _ in layer for s in outs)
        i = j

    # The cube's own faces stay filled whether or not there is a ground
    # behind them: they are what hides the edges on the far side, and
    # without them the thing reads as a wireframe rather than a solid.
    rect = ('  <rect width="%d" height="%d" fill="%s"/>\n' % (size, size, ground)
            if ground else "")
    # An SVG favicon is used by the browser's own chrome, which may be dark
    # or light, so the mark answers to that: on a light tab bar the lines go
    # dark and the faces go pale, which is the same drawing inverted rather
    # than a second one.
    style = ("" if ground else
             "  <style>\n"
             "    @media (prefers-color-scheme: light) {\n"
             "      .e { stroke: #0b0812; }\n"
             "      .f { fill: #f4f2f7; }\n"
             "    }\n"
             "  </style>\n")
    body = "\n".join(out)
    if not ground:
        body = body.replace('fill="#000000"', 'class="f" fill="#0b0812"')
        body = body.replace('stroke="#000000"', 'stroke="none"')

    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d">\n'
            '%s%s'
            '  <g class="e" fill="none" stroke="#ffffff" stroke-width="%s"\n'
            '     stroke-linecap="round" stroke-linejoin="round">\n'
            '%s\n  </g>\n</svg>\n'
            % (size, size, style, rect, outer, body))


def carve(seed, count=6, N=3):
    """Pick blocks to remove. The far corner is never seen, so skip it."""
    rng = random.Random(seed)
    cells = [(x, y, z) for x in range(N) for y in range(N) for z in range(N)]
    cells.remove((0, 0, 0))
    return set(rng.sample(cells, count))


if __name__ == "__main__":
    # What the site ships: a 2x2x2 cube with two blocks taken out, the
    # one nearest the eye so the void faces the viewer, and one low on
    # the left. 2x2 rather than 3x3 because four cells a face still
    # resolve in a 16px browser tab and nine do not.
    CUT = {(1, 1, 1), (0, 1, 0)}
    here = os.path.dirname(os.path.abspath(__file__))
    img = os.path.join(os.path.dirname(here), "img")

    # The browser icon has no ground: the cube sits on whatever the tab bar
    # is, with its own faces still filled so it reads as solid.
    open(os.path.join(img, "favicon.svg"), "w").write(
        build(CUT, outer="1.8", inner="0.45", seam="0.3", pad=2, N=2,
              ground=None))
    print("wrote img/favicon.svg")

    # The home screen tile is composited onto a square by the operating
    # system, so that one keeps its ground.
    open(os.path.join(img, "favicon-tile.svg"), "w").write(
        build(CUT, outer="1.8", inner="0.45", seam="0.3", pad=2, N=2))
    print("wrote img/favicon-tile.svg")
