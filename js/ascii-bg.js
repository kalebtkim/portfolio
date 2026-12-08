/* Paints ascii-magic pieces as a background layer running the length of
   the page.

   The layout is worked out here rather than written down in CSS, because
   how many tiles it takes to cover a page depends on how tall that page
   turns out to be, and that is not known until it has been laid out. Tiles
   are spaced down the field on a regular rhythm and alternate between a
   left and a right band, with the piece, the exact offset, the width and
   the opacity all jittered: regular enough not to read as litter, varied
   enough not to read as wallpaper.

   These are decoration, so the whole thing is built around costing little:

   - each tile is watched on its own, and a tile that is not on screen is
     not painted at all, so a long page costs no more per frame than a
     short one;
   - one timer drives every visible tile, at a fraction of the pieces' own
     frame rates;
   - the layer re-lays itself out when the page changes height, debounced,
     and only when the change is big enough to call for another tile;
   - reduced motion gets one still frame and no timer.

   Markup: <div class="bgfield" data-pieces="a,b,c"></div> */
window.initAsciiBackground = function () {
  "use strict";

  var FPS = 6;            /* the layer's own rate, well under the pieces' own */
  var CELL = 7;           /* px per character before CSS scales the tile */
  var SPACING = 300;      /* roughly one tile per this many px of page */
  var MAX = 18;

  var fields = document.querySelectorAll(".bgfield");
  if (!fields.length || !window.ASCII_KIT) { return; }

  var tiles = [];
  var io = null;
  var visible = 0;

  function pieceFor(slug) {
    return window["PIECE_" + String(slug).trim().toUpperCase().replace(/-/g, "_")];
  }

  function build(field) {
    var names = (field.getAttribute("data-pieces") || "").split(",")
      .map(function (n) { return n.trim(); })
      .filter(function (n) { return n && pieceFor(n); });
    if (!names.length) { return; }

    var want = Math.max(2, Math.min(MAX, Math.round(field.offsetHeight / SPACING)));

    /* a bag, reshuffled when it empties, so no piece repeats until every
       one of them has had a turn */
    var bag = [];
    function nextName() {
      if (!bag.length) {
        bag = names.slice();
        for (var i = bag.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = bag[i]; bag[i] = bag[j]; bag[j] = t;
        }
      }
      return bag.pop();
    }

    for (var i = 0; i < want; i++) {
      var piece = pieceFor(nextName());
      var meta = piece.meta;

      var cv = document.createElement("canvas");
      cv.className = "bgtile";
      cv.setAttribute("aria-hidden", "true");
      cv.width = meta.cols * CELL;
      cv.height = meta.rows * CELL;

      /* the rhythm: one band per tile down the field, sides alternating,
         every value nudged off the grid by a little */
      var band = (i + 0.5) / want;
      var top = (band + (Math.random() - 0.5) * 0.5 / want) * 100;
      var left = i % 2 ? 44 + Math.random() * 18 : 1 + Math.random() * 16;
      /* The drawing lives in the top right of the first screen. A tile
         landing on it competes with the one thing the hero has to look
         at, so the first band keeps to the left. */
      if (top < (window.innerHeight / Math.max(1, field.offsetHeight)) * 100) {
        left = Math.min(left, 10);
      }
      cv.style.top = top.toFixed(2) + "%";
      cv.style.left = left.toFixed(2) + "%";
      cv.style.width = (34 + Math.random() * 14).toFixed(1) + "%";
      cv.style.opacity = (0.62 + Math.random() * 0.3).toFixed(3);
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
        on: false,
        offset: Math.random() * 20
      });
    }
  }

  /* The pieces ship with their own palettes - terminal greens, editor
     blues. None of that belongs on a page this light, and the point of
     the layer is to be felt rather than read, so the palette is thrown
     away and every cell is painted in one grey a few steps off the
     background. What varies is which glyphs are lit, not their colour. */
  var ASH = "#e4e1d8";

  function paint(tile, t) {
    var m = tile.meta, ctx = tile.ctx, fr = tile.frame(t);
    ctx.clearRect(0, 0, tile.cv.width, tile.cv.height);
    ctx.fillStyle = ASH;
    for (var r = 0; r < m.rows; r++) {
      var y = r * CELL + CELL / 2;
      for (var x = 0; x < m.cols; x++) {
        var i = r * m.cols + x;
        var ch = fr.ch[i];
        if (!ch || ch === " ") { continue; }
        ctx.fillText(ch, x * CELL + CELL / 2, y);
      }
    }
  }

  var running = false, t0 = 0, raf = 0, step = -1;

  function loop(now) {
    if (!running) { return; }
    raf = window.requestAnimationFrame(loop);
    if (!t0) { t0 = now; }
    var s = Math.floor(((now - t0) / 1000) * FPS);
    if (s === step) { return; }
    step = s;
    for (var i = 0; i < tiles.length; i++) {
      if (tiles[i].on) { paint(tiles[i], s / FPS + tiles[i].offset); }
    }
  }
  function start() {
    if (running) { return; }
    running = true; t0 = 0;
    raf = window.requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
  }

  function watch() {
    if (!window.IntersectionObserver) {
      tiles.forEach(function (t) { t.on = true; });
      visible = tiles.length;
      start();
      return;
    }
    io = new window.IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var tile = null;
        for (var i = 0; i < tiles.length; i++) {
          if (tiles[i].cv === e.target) { tile = tiles[i]; break; }
        }
        if (!tile || tile.on === e.isIntersecting) { return; }
        tile.on = e.isIntersecting;
        visible += e.isIntersecting ? 1 : -1;
        /* a tile coming into view gets a frame at once rather than waiting
           for the next tick, so nothing scrolls into an empty rectangle */
        if (e.isIntersecting) { paint(tile, tile.offset); }
      });
      /* No timer. These sit a few steps off the background and are read
         as texture, not as animations; paying a repaint for them showed
         up as dropped frames on the drawing beside them. Each tile gets
         one frame when it first comes into view and keeps it. */
      if (visible <= 0) { stop(); }
    }, { rootMargin: "200px 0px" });
    tiles.forEach(function (t) { io.observe(t.cv); });
  }

  function layout() {
    if (io) { io.disconnect(); io = null; }
    stop();
    visible = 0;
    tiles.forEach(function (t) { t.cv.remove(); });
    tiles = [];
    Array.prototype.forEach.call(fields, build);
    tiles.forEach(function (t) { paint(t, t.offset); });

    if (window.reducedMotion && window.reducedMotion()) { return; }
    watch();
  }

  function wanted() {
    var n = 0;
    Array.prototype.forEach.call(fields, function (f) {
      n += Math.max(2, Math.min(MAX, Math.round(f.offsetHeight / SPACING)));
    });
    return n;
  }

  layout();
  var lastWant = wanted();

  /* The page grows when a see-more opens and shrinks when it closes, and a
     taller page wants more tiles. Relaid out only when the count would
     actually change, so a few pixels of reflow does not reshuffle the whole
     layer under the reader. */
  var queued = false;
  function maybeRelayout() {
    if (queued) { return; }
    queued = true;
    window.setTimeout(function () {
      queued = false;
      var w = wanted();
      if (w !== lastWant) { lastWant = w; layout(); }
    }, 260);
  }
  window.addEventListener("resize", maybeRelayout, { passive: true });
  if (window.ResizeObserver) {
    var ro = new window.ResizeObserver(maybeRelayout);
    Array.prototype.forEach.call(fields, function (f) { ro.observe(f); });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { stop(); } else if (visible > 0) { start(); }
  });
};
