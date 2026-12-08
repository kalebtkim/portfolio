/* The drawing that builds itself.

   Three line drawings - the ISS, an F-35 and a Falcon Heavy - laid down on
   one canvas as if a pen were going over them, fast. The data is
   centrelines (js/artwork.js): one polyline per stroke, not an outline
   around each stroke, so the pen goes up each line once rather than up one
   side and back down the other.

   Three pens, not one: each drawing is drawn by its own, all three running
   at once and all three landing together. Each pen gets its own rate - its
   own length over the same span of time - so the launcher, which is a
   quarter of the line the aircraft is, does not finish in a quarter of the
   time and leave the other two still going.

   It is a canvas and not a few hundred SVG paths with their own dash
   animations on purpose. Each frame only draws the segments that are new
   since the last one - nothing is cleared and nothing is re-rendered - so
   the cost of a frame is the length of line added in it, and when the
   drawing finishes the canvas is a still image with no running cost at
   all. A field of animated SVG paths would have kept the compositor busy
   for as long as the page was open. */
(function () {
  "use strict";

  var ART = window.ARTWORK;
  if (!ART) { return; }

  /* Where each drawing sits, as a fraction of the canvas box, and how big.
     Two of them now: the station above and to the right, the aircraft
     below and to the left, close enough to read as one picture. */
  var PLAN = [
    /* The station is the wider, flatter shape of the two, so it takes the
       full width across the top and the aircraft sits below it. Tipped a
       few degrees, which lifts the near solar array clear of the tail
       fins - they stop short of each other rather than overlap. */
    { art: "iss",    x: 0.18, y: -0.14, w: 1.25, rot: 4 },
    { art: "f35",    x: 0.00, y: 0.44, w: 0.62 }
  ];
  var MARGIN = 0.012;        /* of the shorter side, kept clear all round */

  var INK = "#2a2c33";
  /* Lighter than a hairline. Below 1px a stroke is drawn by antialiasing
     rather than by pixels, so the weight comes out as a grey rather than
     as a thinner black line - which is the right answer here: it has to
     read as the lightest thing on a page set in Segoe UI at 300. */
  var LINE = 0.42;           /* css px */
  var SECONDS = 1.5;         /* the whole drawing, start to finish */
  var HOLD = 120;            /* a beat before the pens start, in ms */

  var canvas = document.getElementById("artwork");
  if (!canvas) { return; }
  var ctx = canvas.getContext("2d");

  /* The shading goes on a canvas of its own, behind the lines. It is
     painted once per layout and then faded in by CSS, which the
     compositor does for free - on the line canvas a fade would mean
     clearing and re-drawing every stroke every frame, and the whole
     point of drawing progressively is that nothing is ever re-drawn. */
  var fillCanvas = document.getElementById("artfill");
  var fctx = fillCanvas ? fillCanvas.getContext("2d") : null;
  var fillShapes = [];

  var pens = [];             /* one per drawing, each with its own cursor */
  var box = { w: 0, h: 0 };

  /* ---- placing ------------------------------------------------------- */

  function layout(w, h) {
    pens = [];
    var all = [];
    var shapes = [];
    PLAN.forEach(function (p) {
      var a = ART[p.art];
      if (!a) { return; }
      var scale = (p.w * w) / a.w;
      var ox = p.x * w;
      /* Both offsets are measured against the same side. Against h, the
         composition reshaped with the canvas: on the square box at desktop
         the aircraft sat well below the station, and on the short wide box
         a phone gets, the same numbers pulled it up through the near solar
         array. The fit guard below already handles the box; the arrangement
         itself should not depend on it. */
      var oy = p.y * w;
      /* Rotation and squash happen about the drawing's own centre, before
         it is placed, so turning one does not move it off its spot. */
      var rad = (p.rot || 0) * Math.PI / 180;
      var cos = Math.cos(rad), sin = Math.sin(rad);
      var sq = p.squash || 1;        /* across its short axis */
      var st = p.stretch || 1;       /* along its long axis */
      var cx = a.w / 2, cy = a.h / 2;
      var strokes = a.s.map(function (pts) {
        var out = new Array(pts.length);   /* a fresh copy each layout */
        for (var i = 0; i < pts.length; i++) {
          var px = (pts[i][0] - cx) * sq, py = (pts[i][1] - cy) * st;
          var rx = px * cos - py * sin + cx;
          var ry = px * sin + py * cos + cy;
          out[i] = [ox + rx * scale, oy + ry * scale];
        }
        return { pts: out, len: 0 };
      });
      var tones = a.fg || [];
      var fills = (a.f || []).map(function (pts, fi) {
        var out = new Array(pts.length);
        out.tone = tones.length ? tones[fi] : 0.5;
        for (var i = 0; i < pts.length; i++) {
          var fx = (pts[i][0] - cx) * sq, fy = (pts[i][1] - cy) * st;
          out[i] = [ox + (fx * cos - fy * sin + cx) * scale,
                    oy + (fx * sin + fy * cos + cy) * scale];
        }
        return out;
      });
      shapes = shapes.concat(fills);
      pens.push({ strokes: strokes, total: 0, at: 0, within: 0, drawn: 0 });
      all = all.concat(strokes);
    });
    box.w = w;
    box.h = h;
    if (!all.length) { return; }

    /* Fit, rather than trust the plan. The numbers above say where each
       drawing sits relative to the others; whether the three of them
       together fit the box depends on the box, and at some widths they did
       not - the launcher's engines and the aircraft's nose ran off the
       bottom edge. Measure what was actually placed, then scale and centre
       it so the whole composition is inside with a margin. The arrangement
       survives because every point gets the same transform. */
    var lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    all.forEach(function (s) {
      s.pts.forEach(function (p) {
        if (p[0] < lo[0]) { lo[0] = p[0]; }
        if (p[1] < lo[1]) { lo[1] = p[1]; }
        if (p[0] > hi[0]) { hi[0] = p[0]; }
        if (p[1] > hi[1]) { hi[1] = p[1]; }
      });
    });
    var m = MARGIN * Math.min(w, h);
    var k = Math.min((w - 2 * m) / (hi[0] - lo[0] || 1),
                     (h - 2 * m) / (hi[1] - lo[1] || 1));
    var dx = (w - (hi[0] - lo[0]) * k) / 2 - lo[0] * k;
    var dy = (h - (hi[1] - lo[1]) * k) / 2 - lo[1] * k;

    /* The fills take the same transform as the lines, so the grey stays
       under the edge it belongs to at every size. */
    fillShapes = shapes.map(function (poly) {
      var out = poly.map(function (p) { return [p[0] * k + dx, p[1] * k + dy]; });
      out.tone = poly.tone;
      return out;
    });

    pens.forEach(function (pen) {
      pen.total = 0;
      pen.strokes.forEach(function (s) {
        var len = 0;
        for (var i = 0; i < s.pts.length; i++) {
          s.pts[i][0] = s.pts[i][0] * k + dx;
          s.pts[i][1] = s.pts[i][1] * k + dy;
          if (i) {
            len += Math.hypot(s.pts[i][0] - s.pts[i - 1][0],
                              s.pts[i][1] - s.pts[i - 1][1]);
          }
        }
        s.len = len;
        pen.total += len;
      });
    });
  }

  /* Two greys and a tone per surface between them: a panel turned to the
     light sits near the page, one turned away a little under it. Both
     ends are light - the drawing is read by its lines, and the shading is
     only there to say which way a surface faces. */
  var FILL_LIT = [252, 251, 248];
  var FILL_DIM = [229, 227, 219];

  function tint(t) {
    if (!(t >= 0)) { t = 0.5; }
    var c = [0, 0, 0];
    for (var i = 0; i < 3; i++) {
      c[i] = Math.round(FILL_DIM[i] + (FILL_LIT[i] - FILL_DIM[i]) * t);
    }
    return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
  }

  function paintFill(w, h, dpr) {
    if (!fctx) { return; }
    fillCanvas.width = Math.round(w * dpr);
    fillCanvas.height = Math.round(h * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.clearRect(0, 0, w, h);
    /* Painted in the order they were emitted - largest first - so a small
       part lands on top of the assembly it belongs to rather than under it. */
    fillShapes.forEach(function (poly) {
      fctx.fillStyle = tint(poly.tone);
      fctx.beginPath();
      fctx.moveTo(poly[0][0], poly[0][1]);
      for (var i = 1; i < poly.length; i++) { fctx.lineTo(poly[i][0], poly[i][1]); }
      fctx.closePath();
      fctx.fill();
    });
  }

  function size() {
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) { return false; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = LINE;
    ctx.strokeStyle = INK;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    layout(r.width, r.height);
    paintFill(r.width, r.height, dpr);
    return true;
  }

  /* ---- drawing ------------------------------------------------------- */

  /* Lay down `budget` px of line for one pen, continuing from wherever it
     stopped. */
  function advance(pen, budget) {
    ctx.beginPath();
    while (budget > 0 && pen.at < pen.strokes.length) {
      var s = pen.strokes[pen.at];
      var pts = s.pts;
      var want = pen.within + budget;
      var run = 0;
      var started = false;
      for (var i = 1; i < pts.length; i++) {
        var ax = pts[i - 1][0], ay = pts[i - 1][1];
        var bx = pts[i][0], by = pts[i][1];
        var seg = Math.hypot(bx - ax, by - ay);
        var end = run + seg;
        if (end <= pen.within) { run = end; continue; }   /* already drawn */

        /* the part of this segment between `within` and `want` */
        var t0 = Math.max(0, (pen.within - run) / (seg || 1));
        var t1 = Math.min(1, (want - run) / (seg || 1));
        if (t1 > t0) {
          if (!started) {
            ctx.moveTo(ax + (bx - ax) * t0, ay + (by - ay) * t0);
            started = true;
          }
          ctx.lineTo(ax + (bx - ax) * t1, ay + (by - ay) * t1);
        }
        run = end;
        if (run >= want) { break; }
      }
      if (s.len - pen.within <= budget) {
        budget -= (s.len - pen.within);
        pen.at += 1;
        pen.within = 0;
      } else {
        pen.within += budget;
        budget = 0;
      }
    }
    ctx.stroke();
  }

  function all() {
    ctx.clearRect(0, 0, box.w, box.h);
    pens.forEach(function (pen) {
      pen.at = 0; pen.within = 0; pen.drawn = pen.total;
      advance(pen, pen.total + 1);
    });
  }

  function rewind() {
    ctx.clearRect(0, 0, box.w, box.h);
    pens.forEach(function (pen) { pen.at = 0; pen.within = 0; pen.drawn = 0; });
  }

  /* ---- the run ------------------------------------------------------- */

  var done = false;
  var t0 = 0;

  function frame(now) {
    if (!t0) { t0 = now; }
    var p = Math.min(1, (now - t0) / (SECONDS * 1000));
    /* Ease out, so the pens slow into their last few lines rather than
       stopping dead on them. One curve for all three: they keep pace with
       each other and land on the same frame. */
    var eased = 1 - Math.pow(1 - p, 2.1);
    pens.forEach(function (pen) {
      var want = pen.total * eased;
      if (want > pen.drawn) {
        advance(pen, want - pen.drawn);
        pen.drawn = want;
      }
    });
    if (p < 1) {
      window.requestAnimationFrame(frame);
    } else {
      done = true;
      canvas.setAttribute("data-done", "1");
    }
  }

  function start() {
    if (!size()) { return; }
    if (window.reducedMotion && window.reducedMotion()) {
      all();
      done = true;
      canvas.setAttribute("data-done", "1");
      return;
    }
    window.setTimeout(function () {
      window.requestAnimationFrame(frame);
    }, HOLD);
  }

  /* On a resize the drawing is replaced rather than replayed: a second
     performance of it while someone drags a window edge is noise. */
  var resizing = null;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizing);
    resizing = window.setTimeout(function () {
      if (!size()) { return; }
      if (done) { all(); } else { rewind(); }
    }, 160);
  }, { passive: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
}());
