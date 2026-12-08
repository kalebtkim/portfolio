/* The small helper the ascii-magic.com pieces import as "../lib/kit.js".
   That file was not part of what was pasted, only the animations were, so
   this is a standalone implementation of the surface they actually use:
   a character grid with a colour index per cell, and the handful of drawing
   calls the pieces make against it.

   A piece calls these and returns g.frame(); the player in js/ascii-bg.js
   paints that frame onto a canvas. Colours are palette indices written as
   single hex digits ("0" to "a"), which is how the pieces write them. */
window.ASCII_KIT = (function () {
  "use strict";

  /* the pieces pass a list of hex colours; the player reads it back off meta */
  function palette(list) { return list.slice(); }

  var TAU = Math.PI * 2;

  /* A cell's colour is written as one character, and KEYS is the alphabet
     those characters come from: KEYS[i] stands for palette entry i. The
     first sixteen are the hex digits, which is what the earlier pieces
     write by hand, so they keep working unchanged - the rest only exist
     because a piece with a fifty-colour palette cannot say what it means
     in one hex digit. */
  var KEYS = ("0123456789abcdefghijklmnopqrstuvwxyz" +
              "ABCDEFGHIJKLMNOPQRSTUVWXYZ+/").split("");
  var INDEX = {};
  KEYS.forEach(function (k, i) { INDEX[k] = i; });
  function keyIndex(k) { var i = INDEX[k]; return i === undefined ? 0 : i; }

  function clamp(v, lo, hi) {
    if (lo === undefined) { lo = 0; hi = 1; }
    return v < lo ? lo : v > hi ? hi : v;
  }

  function parseHex(h) {
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function toHex(c) {
    return "#" + c.map(function (v) {
      v = Math.max(0, Math.min(255, Math.round(v)));
      return (v < 16 ? "0" : "") + v.toString(16);
    }).join("");
  }

  /* n colours spread evenly along a run of stops. */
  function gradient(stops, n) {
    var pts = stops.map(parseHex), out = [];
    for (var i = 0; i < n; i++) {
      var u = n === 1 ? 0 : (i / (n - 1)) * (pts.length - 1);
      var a = Math.min(Math.floor(u), pts.length - 2), f = u - a;
      out.push(toHex([0, 1, 2].map(function (k) {
        return pts[a][k] + (pts[a + 1][k] - pts[a][k]) * f;
      })));
    }
    return out;
  }

  /* mulberry32: a small seeded generator, so a piece draws the same thing
     on every machine and on every reload. */
  function rng(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function spot(ix, iy, seed) {
    var h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^
            Math.imul(seed | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  /* Value noise, smoothstepped between lattice points, in 0..1. */
  function noise2(x, y, seed) {
    var x0 = Math.floor(x), y0 = Math.floor(y);
    var fx = x - x0, fy = y - y0;
    var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = spot(x0, y0, seed), b = spot(x0 + 1, y0, seed);
    var c = spot(x0, y0 + 1, seed), d = spot(x0 + 1, y0 + 1, seed);
    var top = a + (b - a) * sx, bot = c + (d - c) * sx;
    return top + (bot - top) * sy;
  }

  var BOX = {
    round: ["╭", "╮", "╰", "╯", "─", "│"],
    light: ["┌", "┐", "└", "┘", "─", "│"],
    heavy: ["┏", "┓", "┗", "┛", "━", "┃"]
  };

  function Grid(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.ch = new Array(cols * rows);
    this.co = new Array(cols * rows);
    this.clear();
  }

  Grid.prototype.clear = function (ch, col) {
    if (ch !== undefined) {
      for (var j = 0, m = this.cols * this.rows; j < m; j++) {
        this.ch[j] = ch;
        this.co[j] = col === undefined ? "0" : col;
      }
      return;
    }
    for (var i = 0, n = this.cols * this.rows; i < n; i++) {
      this.ch[i] = " ";
      this.co[i] = "0";
    }
  };

  /* every write goes through here, so one bounds check covers the lot and a
     piece drawing off the edge is simply clipped rather than corrupting a
     neighbouring row */
  Grid.prototype.set = function (x, y, c, col) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) { return; }
    if (c === undefined || c === null) { return; }
    var i = y * this.cols + x;
    this.ch[i] = c;
    this.co[i] = col === undefined ? "0" : col;
  };

  Grid.prototype.text = function (x, y, s, col) {
    s = String(s === undefined || s === null ? "" : s);
    for (var i = 0; i < s.length; i++) { this.set(x + i, y, s[i], col); }
  };

  Grid.prototype.hline = function (x0, x1, y, c, col) {
    if (x1 < x0) { var t = x0; x0 = x1; x1 = t; }
    for (var x = Math.round(x0); x <= Math.round(x1); x++) { this.set(x, y, c, col); }
  };

  Grid.prototype.vline = function (x, y0, y1, c, col) {
    if (y1 < y0) { var t = y0; y0 = y1; y1 = t; }
    for (var y = Math.round(y0); y <= Math.round(y1); y++) { this.set(x, y, c, col); }
  };

  Grid.prototype.fill = function (x, y, w, h, c, col) {
    for (var r = 0; r < h; r++) {
      for (var k = 0; k < w; k++) { this.set(x + k, y + r, c, col); }
    }
  };

  /* w and h are the full outside size, matching how the pieces call it:
     box(0, 0, W, H, ...) draws the frame around the whole grid */
  Grid.prototype.box = function (x, y, w, h, style, col) {
    var b = BOX[style] || BOX.light;
    x = Math.round(x); y = Math.round(y);
    w = Math.round(w); h = Math.round(h);
    var x1 = x + w - 1, y1 = y + h - 1;
    this.hline(x + 1, x1 - 1, y, b[4], col);
    this.hline(x + 1, x1 - 1, y1, b[4], col);
    this.vline(x, y + 1, y1 - 1, b[5], col);
    this.vline(x1, y + 1, y1 - 1, b[5], col);
    this.set(x, y, b[0], col);
    this.set(x1, y, b[1], col);
    this.set(x, y1, b[2], col);
    this.set(x1, y1, b[3], col);
  };

  Grid.prototype.frame = function () {
    return { cols: this.cols, rows: this.rows, ch: this.ch, co: this.co };
  };

  return {
    Grid: Grid, palette: palette, KEYS: KEYS, keyIndex: keyIndex,
    gradient: gradient, noise2: noise2, rng: rng, clamp: clamp, TAU: TAU
  };
})();
