/* "apollonian gasket" - from ascii-magic.com's library. MIT licensed.
   https://www.ascii-magic.com

   An Apollonian gasket of shaded pearls, every gap filled by smaller
   tangent circles, while the view glides in toward a tangency point and
   back out.

   The animation is the piece's own, transcribed as written. What is added
   here is the plumbing it was published without: its ES module imports
   become the one global in js/ascii-kit.js, and the frame it returns - a
   grid of characters with a palette key per cell - is handed back in the
   shape js/hero.js reads, which is a block of text plus one index per
   cell. meta carries the two numbers the player cannot guess for itself:
   how large to set a glyph against its cell, and what to keep in frame
   when the art overflows the band. */
window.APOLLONIAN_GASKET = (function () {
  "use strict";

  var KIT = window.ASCII_KIT;
  var Grid = KIT.Grid, palette = KIT.palette, gradient = KIT.gradient;
  var KEYS = KIT.KEYS, clamp = KIT.clamp, TAU = KIT.TAU;

  var RAMPS = [
    ["#1a0a3a", "#3a1a7a", "#6a3ac0", "#a87af0", "#e8d8ff"],
    ["#0a2a3a", "#145a7a", "#2a9ac0", "#7ad8f0", "#e0faff"],
    ["#3a0a1a", "#7a1a3a", "#c03a6a", "#f08aa8", "#ffe0ea"],
    ["#2a2008", "#6a5014", "#b08a2a", "#f0c860", "#fff4d0"]
  ];

  var all = [], G = {};
  function add(n, c) { G[n] = all.length; all.push.apply(all, c); }
  RAMPS.forEach(function (r, i) { add("r" + i, gradient(r, 6)); });
  add("ring", ["#2a2a40", "#6a6a90"]);
  add("gap", ["#05050a", "#0a0a14"]);

  var meta = {
    name: "apollonian gasket",
    category: "algorithms",
    note: "pearls in every gap, the view gliding in toward a tangency point",
    /* Published at 96x36, which on a band this wide puts two of the
       largest pearls across the whole of it and leaves no gasket to see.
       The piece scales with its own grid - everything is derived from
       rows - so a finer one is the same composition with more of it in
       view, at the cost of more cells to draw. 160x60 is about the number
       of cells the scene this replaced was drawing, at a lower frame
       rate to match. */
    cols: 160,
    rows: 60,
    fps: 20,
    ground: "#05050a",
    /* Shade blocks are meant to fill their cell edge to edge, unlike the
       halftone dots the player was written for, which are drawn larger
       than the cell so they stay round. */
    glyphScale: 1.08,
    tile: true,
    /* Written for a terminal: every x is doubled on the way out, so a cell
       has to be half as wide as it is tall or the circles are not round
       - they come out as ellipses twice their proper width. */
    cellAspect: 0.5,
    font: '"DejaVu Sans Mono", "Menlo", "Consolas", monospace',
    /* Nothing in this one wants holding at the edge of frame the way a
       sun does, so the middle of the gasket is what the crop keeps. */
    focus: { col: 80, row: 30, x: 0.5, y: 0.88 },
    palette: palette(all)
  };

  function K(n, i) { return KEYS[G[n] + i]; }
  var SH = "░▒▓█";
  var P = 24;

  function gasket(minR) {
    /* circles as [k, x, y, gen]; k is signed curvature, the outer circle
       has k = -1 */
    var out = [];
    var O = [-1, 0, 0, 0], A = [2, 0.5, 0, 1], B = [2, -0.5, 0, 1];
    var C = [3, 0, 2 / 3, 2], D = [3, 0, -2 / 3, 2];
    out.push(A, B, C, D);

    function refl(c1, c2, c3, old, gen) {
      var k = 2 * (c1[0] + c2[0] + c3[0]) - old[0];
      var kx = 2 * (c1[0] * c1[1] + c2[0] * c2[1] + c3[0] * c3[1]) - old[0] * old[1];
      var ky = 2 * (c1[0] * c1[2] + c2[0] * c2[2] + c3[0] * c3[2]) - old[0] * old[2];
      return [k, kx / k, ky / k, gen];
    }
    function rec(c1, c2, c3, old, depth) {
      var n = refl(c1, c2, c3, old, depth);
      if (1 / n[0] < minR || out.length > 9000) { return; }
      out.push(n);
      rec(c1, c2, n, c3, depth + 1);
      rec(c1, c3, n, c2, depth + 1);
      rec(c2, c3, n, c1, depth + 1);
    }
    rec(O, A, C, B, 3); rec(O, B, C, A, 3); rec(A, B, C, O, 3);
    rec(O, A, D, B, 3); rec(O, B, D, A, 3); rec(A, B, D, O, 3);
    out.sort(function (a, b) { return a[0] - b[0]; });
    return out;
  }

  function create() {
    var cols = meta.cols, rows = meta.rows;
    var g = new Grid(cols, rows);
    var C = gasket(0.0016);

    /* zoom target: a small pearl tucked into a gap, surrounded by ever
       smaller ones */
    var tx = 0, ty = 0, bd = 1e9, i;
    for (i = 0; i < C.length; i++) {
      var r0 = 1 / C[i][0];
      if (r0 < 0.012 || r0 > 0.02) { continue; }
      var d0 = Math.sqrt(Math.pow(C[i][1] - 0.32, 2) + Math.pow(C[i][2] - 0.42, 2));
      if (d0 < bd) { bd = d0; tx = C[i][1]; ty = C[i][2]; }
    }

    return function (t, out) {
      var ph = (1 - Math.cos((t / P) * TAU)) / 2;
      var zoom = Math.exp(ph * Math.log(26));
      var fx = tx * (1 - 1 / zoom), fy = ty * (1 - 1 / zoom);
      var rot = Math.sin((t / P) * TAU) * 0.5;
      var cr = Math.cos(rot), sr = Math.sin(rot);
      var S = rows * 0.49 * zoom;      /* world unit in rows; x doubles */
      var x, y;

      g.clear(" ", " ");
      for (y = 0; y < rows; y++) {
        for (x = 0; x < cols; x++) {
          g.set(x, y, (x + y) & 1 ? "·" : " ", K("gap", 1));
        }
      }

      for (var c = 0; c < C.length; c++) {
        var k = C[c][0], wx = C[c][1], wy = C[c][2], gen = C[c][3];
        var r = 1 / k, rs = r * S;
        if (rs < 0.35) { continue; }
        var dx0 = wx - fx, dy0 = wy - fy;
        var sx = cols / 2 + (dx0 * cr - dy0 * sr) * S * 2;
        var sy = rows / 2 + (dx0 * sr + dy0 * cr) * S;
        if (sx + rs * 2 < 0 || sx - rs * 2 > cols ||
            sy + rs < 0 || sy - rs > rows) { continue; }

        var ramp = "r" + (gen % 4);
        if (rs < 0.8) { g.set(sx, sy, rs < 0.55 ? "•" : "●", K(ramp, 3)); continue; }

        var x0 = Math.max(0, Math.floor(sx - rs * 2));
        var x1 = Math.min(cols - 1, Math.ceil(sx + rs * 2));
        var y0 = Math.max(0, Math.floor(sy - rs));
        var y1 = Math.min(rows - 1, Math.ceil(sy + rs));
        for (y = y0; y <= y1; y++) {
          for (x = x0; x <= x1; x++) {
            var u = (x + 0.5 - sx) / (rs * 2), v = (y + 0.5 - sy) / rs;
            var d2 = u * u + v * v;
            if (d2 > 1) { continue; }
            /* pearl shading lit from the upper left */
            var z = Math.sqrt(1 - d2);
            var l = clamp(0.25 + 0.75 * (-u * 0.45 - v * 0.55 + z * 0.7));
            if (rs > 2 && 1 - Math.sqrt(d2) < 0.9 / rs) {
              g.set(x, y, "▒", K("ring", 1));
              continue;
            }
            g.set(x, y, SH[Math.min(3, Math.floor(l * 4))],
                  K(ramp, Math.min(5, Math.floor(l * 6))));
          }
        }
      }

      /* Out in the shape js/hero.js wants: the rows as one block of text,
         and the palette index for each cell written into its array. */
      var fr = g.frame(), color = out && out.color, lines = [];
      for (y = 0; y < rows; y++) {
        var line = "";
        for (x = 0; x < cols; x++) {
          var ix = y * cols + x;
          line += fr.ch[ix] === undefined ? " " : fr.ch[ix];
          if (color) { color[ix] = KIT.keyIndex(fr.co[ix]); }
        }
        lines.push(line);
      }
      return lines.join("\n");
    };
  }

  return { meta: meta, create: create };
}());
