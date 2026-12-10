/* The drawing that builds itself.

   Two line drawings - the ISS and an F-35 - laid down on one canvas as if
   a pen were going over them, fast. The data is
   centrelines (js/artwork.js): one polyline per stroke, not an outline
   around each stroke, so the pen goes up each line once rather than up one
   side and back down the other.

   A pen each, not one between them: both drawings are drawn at once and
   both land together. Each pen gets its own rate - its own length over
   the same span of time - so the aircraft, which is a shorter line than
   the station, does not finish early and leave the other still going.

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
       top and the aircraft sits below it. The two sizes are not chosen by
       eye: at the old pair the aircraft's ink was packed into a third of
       the area and read 40% heavier at the same stroke width. These put
       their ink per area within two percent of each other, so one stroke
       weight reads as one stroke weight. */
    { art: "iss",    x: 0.18, y: -0.09, w: 1.15, rot: 3 },
    { art: "f35",    x: 0.00, y: 0.34, w: 0.74 }
  ];
  var MARGIN = 0.012;        /* of the shorter side, kept clear all round */

  var INK = "#2a2c33";
  /* Lighter than a hairline. Below 1px a stroke is drawn by antialiasing
     rather than by pixels, so the weight comes out as a grey rather than
     as a thinner black line - which is the right answer here: it has to
     read as the lightest thing on a page set in Segoe UI at 300. */
  var LINE = 0.30;           /* css px */
  var SECONDS = 1.5;         /* the whole drawing, start to finish */
  var HOLD = 120;            /* a beat before the pens start, in ms */

  /* ---- the hand ------------------------------------------------------
     The data is machine-exact: a trace of a drawing and a projection of a
     CAD model, both dead straight where they should be. Drawn as they
     are, they read as a plot rather than as a drawing. These give the
     line a hand without losing the shape - a slow wander across each
     stroke, a little overshoot at the ends where a pen carries past the
     corner, and a second pass over some of the longer lines, which is
     what anyone sketching does without thinking about it.

     All of it is baked in once, at layout: the pen still draws a fixed
     set of points, so the wobble costs nothing per frame and does not
     shimmer when the page is resized. */
  var WANDER = 1.9;          /* css px, how far the line strays */
  var WAVE = 0.07;           /* how often it strays, per px of stroke */
  var OVER = 3.4;            /* css px a stroke carries past its end */
  var TWICE = 0.42;          /* share of long strokes gone over again */
  var PRESS = 0.42;          /* how much lighter the lightest stroke is */

  var canvas = document.getElementById("artwork");
  if (!canvas) { return; }
  var ctx = canvas.getContext("2d");


  var pens = [];             /* one per drawing, each with its own cursor */
  var box = { w: 0, h: 0 };

  function seeded(n) {
    var a = (n * 2246822519 + 0x9E3779B9) >>> 0;
    a = Math.imul(a ^ (a >>> 15), 1 | a);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  }

  function runLength(pts) {
    var len = 0;
    for (var i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    return len;
  }

  /* Pushes a stroke off its own line, sideways, by an amount that rolls
     slowly along it - two waves of different periods so it never looks
     like a sine - and lets both ends carry a little past the corner. */
  function sketch(pts, id) {
    var n = pts.length;
    var ph1 = seeded(id * 3 + 1) * 6.283;
    var ph2 = seeded(id * 3 + 2) * 6.283;
    var amp = WANDER * (0.45 + 0.85 * seeded(id * 3 + 3));
    var s = 0;
    var out = new Array(n);
    for (var i = 0; i < n; i++) {
      if (i) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); }
      var a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : n - 1;
      var tx = pts[b][0] - pts[a][0], ty = pts[b][1] - pts[a][1];
      var tl = Math.hypot(tx, ty) || 1;
      var nx = -ty / tl, ny = tx / tl;        /* the stroke's own normal */
      var w = Math.sin(s * WAVE + ph1) + 0.45 * Math.sin(s * WAVE * 2.7 + ph2);
      /* Pinned at the ends: a stroke that wandered at its last point
         would not meet the one it is supposed to join. */
      var hold = Math.min(1, Math.min(i, n - 1 - i) / 2);
      out[i] = [pts[i][0] + nx * w * amp * hold, pts[i][1] + ny * w * amp * hold];
    }
    for (var j = 0; j < n; j++) { pts[j][0] = out[j][0]; pts[j][1] = out[j][1]; }

    /* The overshoot, which is most of what says a person drew it. */
    var o1 = OVER * (0.3 + seeded(id * 3 + 4));
    var o2 = OVER * (0.3 + seeded(id * 3 + 5));
    carry(pts, 0, 1, o1);
    carry(pts, n - 1, n - 2, o2);
  }

  function carry(pts, end, inward, by) {
    var vx = pts[end][0] - pts[inward][0], vy = pts[end][1] - pts[inward][1];
    var l = Math.hypot(vx, vy);
    if (l < 0.001) { return; }
    pts[end][0] += (vx / l) * by;
    pts[end][1] += (vy / l) * by;
  }

  /* ---- placing ------------------------------------------------------- */

  function layout(w, h) {
    pens = [];
    var all = [];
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
        return { pts: out, len: 0, ink: 1 };
      });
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


    /* The hand, applied once the composition is at its final size so the
       wander is the same width of line at every viewport. */
    var hand = 0;
    pens.forEach(function (pen) {
      var extra = [];
      pen.strokes.forEach(function (s) {
        var pts = s.pts;
        for (var i = 0; i < pts.length; i++) {
          pts[i][0] = pts[i][0] * k + dx;
          pts[i][1] = pts[i][1] * k + dy;
        }
        if (pts.length >= 2) {
          sketch(pts, hand);
          /* Pressure. A drawn line is not one weight throughout - some
             are laid down harder than others, and the second pass over a
             line is usually the lighter of the two. */
          s.ink = 1 - PRESS * seeded(hand * 7 + 6);
          var len = runLength(pts);
          if (len > 26 && seeded(hand * 7 + 3) < TWICE) {
            var twin = pts.map(function (p) { return [p[0], p[1]]; });
            sketch(twin, hand + 9173);     /* a different wander, same line */
            extra.push({ pts: twin, len: 0, ink: 0.4 + 0.3 * seeded(hand * 7 + 7) });
          }
        }
        hand += 1;
      });
      pen.strokes = pen.strokes.concat(extra);
    });

    pens.forEach(function (pen) {
      pen.total = 0;
      pen.strokes.forEach(function (s) {
        s.len = runLength(s.pts);
        pen.total += s.len;
      });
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
    return true;
  }

  /* ---- drawing ------------------------------------------------------- */

  /* Lay down `budget` px of line for one pen, continuing from wherever it
     stopped. */
  function advance(pen, budget) {
    /* A path per stroke rather than one for the whole frame: each carries
       its own weight, and a frame only ever touches a few. */
    while (budget > 0 && pen.at < pen.strokes.length) {
      var s = pen.strokes[pen.at];
      var pts = s.pts;
      ctx.beginPath();
      ctx.globalAlpha = s.ink;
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
      ctx.stroke();
      if (s.len - pen.within <= budget) {
        budget -= (s.len - pen.within);
        pen.at += 1;
        pen.within = 0;
      } else {
        pen.within += budget;
        budget = 0;
      }
    }
    ctx.globalAlpha = 1;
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
