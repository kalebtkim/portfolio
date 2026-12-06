/* The drawing that builds itself.

   Three line drawings - the ISS, an F-35 and a Falcon Heavy - laid down on
   one canvas as if a pen were going over them, fast. The data is
   centrelines (js/artwork.js): one polyline per stroke, not an outline
   around each stroke, so the pen goes up each line once rather than up one
   side and back down the other.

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
     Laid out to sit around the text rather than in a row: the station
     across the top, the aircraft below it and larger, the launcher standing
     in the gap at the right. */
  var PLAN = [
    { art: "iss",    x: 0.28, y: 0.00, w: 0.62 },
    { art: "f35",    x: 0.00, y: 0.34, w: 0.70 },
    { art: "rocket", x: 0.86, y: 0.30, w: 0.115 }
  ];
  var MARGIN = 0.012;        /* of the shorter side, kept clear all round */

  var INK = "#2a2c33";
  /* Lighter than a hairline. Below 1px a stroke is drawn by antialiasing
     rather than by pixels, so the weight comes out as a grey rather than
     as a thinner black line - which is the right answer here: it has to
     read as the lightest thing on a page set in Segoe UI at 300. */
  var LINE = 0.42;           /* css px */
  var SECONDS = 2.4;         /* the whole drawing, start to finish */
  var HOLD = 120;            /* a beat before the pen starts, in ms */

  var canvas = document.getElementById("artwork");
  if (!canvas) { return; }
  var ctx = canvas.getContext("2d");

  var plan = [];             /* placed strokes, in drawing order */
  var total = 0;             /* total line length, in css px */
  var box = { w: 0, h: 0 };

  /* ---- placing ------------------------------------------------------- */

  function layout(w, h) {
    plan = [];
    total = 0;
    PLAN.forEach(function (p) {
      var a = ART[p.art];
      if (!a) { return; }
      var scale = (p.w * w) / a.w;
      var ox = p.x * w;
      var oy = p.y * h;
      a.s.forEach(function (pts) {
        var out = new Array(pts.length);   /* a fresh copy each layout */
        var len = 0;
        for (var i = 0; i < pts.length; i++) {
          out[i] = [ox + pts[i][0] * scale, oy + pts[i][1] * scale];
          if (i) {
            len += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
          }
        }
        total += len;
        plan.push({ pts: out, len: len });
      });
    });

    /* Fit, rather than trust the plan. The numbers above say where each
       drawing sits relative to the others; whether the three of them
       together fit the box depends on the box, and at some widths they did
       not - the launcher's engines and the aircraft's nose were running off
       the bottom edge. Measure what was actually placed, then scale and
       centre it so the whole composition is inside with a margin. The
       relative arrangement is preserved because every point gets the same
       transform. */
    if (!plan.length) { box.w = w; box.h = h; return; }
    var lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    plan.forEach(function (s) {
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
    total = 0;
    plan.forEach(function (s) {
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
      total += len;
    });

    box.w = w;
    box.h = h;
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
    return true;
  }

  /* ---- drawing ------------------------------------------------------- */

  var at = 0;                /* index of the stroke being drawn */
  var within = 0;            /* length already laid down inside it */

  /* Lay down `budget` px of line, continuing from wherever the pen is. */
  function advance(budget) {
    ctx.beginPath();
    while (budget > 0 && at < plan.length) {
      var s = plan[at];
      var pts = s.pts;
      var want = within + budget;
      var run = 0;
      var started = false;
      for (var i = 1; i < pts.length; i++) {
        var ax = pts[i - 1][0], ay = pts[i - 1][1];
        var bx = pts[i][0], by = pts[i][1];
        var seg = Math.hypot(bx - ax, by - ay);
        var end = run + seg;
        if (end <= within) { run = end; continue; }   /* already drawn */

        /* the part of this segment between `within` and `want` */
        var t0 = Math.max(0, (within - run) / (seg || 1));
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
      if (s.len - within <= budget) {
        budget -= (s.len - within);
        at += 1;
        within = 0;
      } else {
        within += budget;
        budget = 0;
      }
    }
    ctx.stroke();
  }

  function all() {
    ctx.clearRect(0, 0, box.w, box.h);
    at = 0;
    within = 0;
    advance(total + 1);
  }

  /* ---- the run ------------------------------------------------------- */

  var done = false;
  var t0 = 0;
  var drawn = 0;

  function frame(now) {
    if (!t0) { t0 = now; }
    var want = total * Math.min(1, (now - t0) / (SECONDS * 1000));
    /* ease out, so the pen slows into the last few lines rather than
       stopping dead on them */
    var p = Math.min(1, (now - t0) / (SECONDS * 1000));
    want = total * (1 - Math.pow(1 - p, 2.1));
    if (want > drawn) {
      advance(want - drawn);
      drawn = want;
    }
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
      if (done) {
        all();
      } else {
        drawn = 0;
        at = 0;
        within = 0;
        ctx.clearRect(0, 0, box.w, box.h);
      }
    }, 160);
  }, { passive: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
}());
