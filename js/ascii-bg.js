/* Paints ascii-magic pieces as a background layer.

   These are decoration, not content, so the whole thing is built around
   costing as little as possible:

   - a frame is only drawn when the layer is actually on screen, through an
     IntersectionObserver, so scrolling past stops the work rather than
     hiding it;
   - every tile is driven from one timer rather than each keeping its own,
     and that timer runs at a fraction of the pieces' native frame rates,
     because at this blur nobody can see the difference;
   - the blur and the opacity are CSS on the canvas, not per-pixel work;
   - a tile whose piece failed to load is dropped rather than left blank.

   Markup: <div class="bgfield" data-pieces="code-editor,file-tree"></div>
   The names are the slugs; each needs its js/pieces/<slug>.js loaded. */
window.initAsciiBackground = function () {
  "use strict";

  var FPS = 6;            /* the layer's own rate, well under the pieces' own */
  var CELL = 7;           /* px per character before CSS scales the tile */

  var fields = document.querySelectorAll(".bgfield");
  if (!fields.length || !window.ASCII_KIT) { return; }

  var tiles = [];

  Array.prototype.forEach.call(fields, function (field) {
    var names = (field.getAttribute("data-pieces") || "").split(",");
    names.forEach(function (raw, i) {
      var slug = raw.trim();
      if (!slug) { return; }
      var piece = window["PIECE_" + slug.toUpperCase().replace(/-/g, "_")];
      if (!piece) { return; }

      var meta = piece.meta;
      var cv = document.createElement("canvas");
      cv.className = "bgtile bgtile-" + (i + 1);
      cv.setAttribute("aria-hidden", "true");
      cv.width = meta.cols * CELL;
      cv.height = meta.rows * CELL;
      field.appendChild(cv);

      var ctx = cv.getContext("2d", { alpha: true });
      ctx.font = CELL + "px " + (getComputedStyle(document.documentElement)
        .getPropertyValue("--term") || "monospace");
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      tiles.push({
        frame: piece.create(),
        meta: meta,
        ctx: ctx,
        cv: cv,
        /* so the set does not march in lockstep */
        offset: i * 3.7
      });
    });
  });

  if (!tiles.length) { return; }

  function paint(tile, t) {
    var m = tile.meta, ctx = tile.ctx;
    var fr = tile.frame(t);
    ctx.clearRect(0, 0, tile.cv.width, tile.cv.height);

    var last = null;
    for (var r = 0; r < m.rows; r++) {
      var y = r * CELL + CELL / 2;
      for (var x = 0; x < m.cols; x++) {
        var i = r * m.cols + x;
        var ch = fr.ch[i];
        if (!ch || ch === " ") { continue; }
        var ci = parseInt(fr.co[i], 16);
        var col = m.palette[isNaN(ci) ? 0 : ci] || m.palette[0];
        if (col !== last) { ctx.fillStyle = col; last = col; }
        ctx.fillText(ch, x * CELL + CELL / 2, y);
      }
    }
  }

  var running = false, t0 = 0, raf = 0, step = -1;

  function loop(now) {
    if (!running) { return; }
    raf = window.requestAnimationFrame(loop);
    if (!t0) { t0 = now; }
    var t = (now - t0) / 1000;
    var s = Math.floor(t * FPS);
    if (s === step) { return; }          /* one paint per layer frame */
    step = s;
    for (var i = 0; i < tiles.length; i++) {
      paint(tiles[i], s / FPS + tiles[i].offset);
    }
  }

  function start() {
    if (running) { return; }
    running = true;
    t0 = 0;
    raf = window.requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
  }

  /* one still frame up front, so the layer is never empty before the
     observer has had anything to say */
  for (var i = 0; i < tiles.length; i++) { paint(tiles[i], tiles[i].offset); }

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced && reduced.matches) { return; }

  if (!window.IntersectionObserver) { start(); return; }
  var seen = 0;
  var io = new window.IntersectionObserver(function (entries) {
    entries.forEach(function (e) { seen += e.isIntersecting ? 1 : -1; });
    if (seen > 0) { start(); } else { stop(); }
  }, { rootMargin: "120px" });
  Array.prototype.forEach.call(fields, function (f) { io.observe(f); });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { stop(); } else if (seen > 0) { start(); }
  });
};
