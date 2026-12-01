/* Draws the hero piece onto a canvas and animates it.

   The piece (js/desert-night.js) hands back a grid of characters plus one
   palette index per cell, which this draws onto the canvas one cell at a
   time at 15fps, pausing whenever the canvas is off screen.

   Swap pieces by dropping another file from ascii.rest in alongside this one
   and pointing PIECE at its global. */
(function () {
  var PIECE = window.APOLLONIAN_GASKET;

  window.initHeroArt = function () {
    var cv = document.getElementById("hero-art");
    if (!cv || !PIECE) { return; }

    var meta = PIECE.meta, W = meta.cols, H = meta.rows;
    var frame = PIECE.create();
    var color = new Uint8Array(W * H);
    var ctx = cv.getContext("2d", { alpha: false });
    var cell = 0, cellW = 0, dpr = 1, started = 0, raf = null, lastDraw = -1, stretch = 1;

    function layout() {
      var box = cv.parentNode;
      var cssW = box.clientWidth, cssH = box.clientHeight;
      /* Deliberately 1, not the device's ratio. This is a dot-matrix
         backdrop sitting under a scrim and the name; at 2x it is four
         times the pixels to rasterize and upload, fifteen times a second,
         for detail that the scrim over it hides. Everything else on the
         page still renders at the device's own ratio - this is one canvas,
         not the site. */
      dpr = 1;
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssH * dpr);
      cv.style.width = cssW + "px";
      cv.style.height = cssH + "px";
      // How wide a cell is against its height, which is the piece's to say.
      // A piece written for a terminal assumes a cell about half as wide as
      // it is tall and doubles every x to suit; drawn on square cells it
      // comes out stretched to twice its width, which is what happened to
      // the gasket - its pearls arrived as wide ellipses.
      var aspect = meta.cellAspect || 1;
      // Cover the band in both directions, like background-size: cover, then
      // crop whichever axis overflows.
      cell = Math.max(cssW / (W * aspect), cssH / H);
      cellW = cell * aspect;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      // How large a glyph sits in its cell is the piece's business, not
      // the player's: halftone dots are drawn well over their cell so they
      // stay round and do not go sparse, while shade blocks are meant to
      // meet at the edges. A piece that says nothing gets the dots.
      // A piece drawn in shade blocks needs a face that has them and that
      // advances every glyph the same; the page's own font is neither, and
      // set in it the blocks came out narrower than their cells and the
      // art arrived combed into vertical stripes.
      ctx.font = Math.round(cell * (meta.glyphScale || 1.9)) + "px " +
        (meta.font || getComputedStyle(cv).fontFamily);
      // Even in a monospace face a glyph advances about 0.6 of its height,
      // so a square cell cannot be filled by one without help. The whole
      // frame is drawn through a horizontal stretch that takes the advance
      // out to the cell width, which is what a terminal does, and the
      // blocks meet edge to edge.
      stretch = meta.tile ? cellW / ctx.measureText("\u2588").width : 1;
      // What to keep in frame when the art overflows the band, also the
      // piece's business. A scene wants its subject held - a sun off to one
      // side, a horizon a little past the middle - and something with no
      // subject just wants its middle.
      var artW = W * cellW, artH = H * cell;
      var f = meta.focus;
      var ax = f ? f.x : (cssW < 700 ? 1.32 : 0.72), fc = f ? f.col : 150;
      var ay = f ? f.y : 0.56, fr = f ? f.row : 40;
      cv.dataset.ox = Math.min(0, Math.max(cssW - artW, cssW * ax - fc * cellW));
      cv.dataset.oy = Math.min(0, Math.max(cssH - artH, cssH * ay - fr * cell));
      lastDraw = -1;
    }

    function draw(t) {
      var text = frame(t, { color: color });
      var rows = text.split("\n");
      var ox = +cv.dataset.ox, oy = +cv.dataset.oy;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = meta.ground;
      ctx.fillRect(0, 0, cv.width, cv.height);
      /* Set once for the frame rather than around each of a few thousand
         glyphs; the x coordinates below are divided back out of it. */
      ctx.setTransform(dpr * stretch, 0, 0, dpr, 0, 0);
      for (var r = 0; r < H; r++) {
        var y = oy + (r + 0.5) * cell;
        if (y < -cell || y > cv.height / dpr + cell) { continue; }
        var line = rows[r], last = -1;
        for (var x = 0; x < W; x++) {
          var ch = line[x];
          if (ch === " ") { continue; }
          var c = color[r * W + x];
          if (c !== last) { ctx.fillStyle = meta.palette[c]; last = c; }
          // One cell at a time, centred on it. A run drawn as a single
          // string let the font set the spacing inside it, so the dots
          // drifted off the grid by whatever the glyph advance happened to
          // be. A heavy blur hid that; a light one does not. Measured the
          // same speed as the batched version and as a glyph atlas, so the
          // straightforward one wins.
          ctx.fillText(ch, (ox + (x + 0.5) * cellW) / stretch, y);
        }
      }
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (!started) { started = now; }
      var t = (now - started) / 1000;
      var step = Math.floor(t * meta.fps);
      if (step === lastDraw) { return; }
      lastDraw = step;
      draw(step / meta.fps);
    }

    layout();

    /* The art only needs to run while it is on screen. It used to stop
       solely when the whole tab went to the background, so scrolling
       down to the projects left it redrawing the full canvas every
       frame behind the content. onscreen() gates both that and the
       tab check. */
    var visible = true, awake = true;

    function sync() {
      var want = visible && !document.hidden;
      if (want === awake) { return; }
      awake = want;
      if (!want) {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
      } else if (!raf) {
        started = 0; lastDraw = -1; raf = requestAnimationFrame(tick);
      }
    }

    raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", sync);

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        sync();
      }, { rootMargin: "100px 0px" }).observe(cv);
    }

    var tid;
    window.addEventListener("resize", function () {
      clearTimeout(tid);
      tid = setTimeout(layout, 150);
    });
  };
})();
