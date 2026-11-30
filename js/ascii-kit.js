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

  Grid.prototype.clear = function () {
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

  return { Grid: Grid, palette: palette };
})();
