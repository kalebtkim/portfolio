/* The drawing that assembles itself.

   Two line drawings - the ISS and an F-35 - that arrive in pieces and
   settle into one picture. Each drawing is cut into parts (the `g` array
   in js/artwork.js gives every stroke its part), each part starts out
   somewhere off its mark, and anime.js brings them in on a stagger so the
   thing builds across the frame rather than appearing.

   The parts are spatial clusters, not the station's real assemblies: the
   ISS lost its part names when it was reduced to polylines and the
   aircraft never had any, being a trace of a drawing. Clustered by where
   the strokes sit, the lumps come out as a person would name them anyway
   - a pair of arrays, a run of truss, the nose, a wing.

   Where each part comes in from is not random per load: a part's offset,
   its spin and its delay all come from its own index, so the same piece
   flies the same path every time, and a relayout mid-flight does not
   re-deal the animation.

   This one does clear and redraw every frame, unlike the pen it replaces -
   there is no way to move a part that is already on the canvas. The cost
   is bounded: about fifteen thousand points a frame for a second and a
   half, and then it stops and the canvas is a still image again. */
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
  var LINE = 0.42;           /* css px */
  var FLIGHT = 820;          /* one part's own flight, in ms */
  var STAGGER = 24;          /* between one part leaving and the next */
  var HOLD = 140;            /* a beat before the first part starts */
  /* Far enough out to read as coming in, near enough that the frame is
     not empty while it happens - at half the long side the first third
     of the animation was mostly bare page. */
  var SPREAD = 0.30;         /* how far out a part starts, of the long side */
  var SPIN = 11;             /* degrees a part is turned by, at most */

  var canvas = document.getElementById("artwork");
  if (!canvas) { return; }
  var ctx = canvas.getContext("2d");


  var parts = [];            /* every part of both drawings, in flight order */
  var box = { w: 0, h: 0 };

  /* Each part's start is drawn from its own index, so the piece that comes
     in from the lower left comes in from the lower left on every load. */
  function seeded(n) {
    var a = (n * 2246822519 + 0x9E3779B9) >>> 0;
    a = Math.imul(a ^ (a >>> 15), 1 | a);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  }

  /* ---- placing ------------------------------------------------------- */

  function layout(w, h) {
    parts = [];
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
      var gs = a.g || [];
      var strokes = a.s.map(function (pts, si) {
        var out = new Array(pts.length);   /* a fresh copy each layout */
        for (var i = 0; i < pts.length; i++) {
          var px = (pts[i][0] - cx) * sq, py = (pts[i][1] - cy) * st;
          var rx = px * cos - py * sin + cx;
          var ry = px * sin + py * cos + cy;
          out[i] = [ox + rx * scale, oy + ry * scale];
        }
        return { pts: out, g: p.art + ":" + (gs.length ? gs[si] : 0) };
      });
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


    var by = {};
    all.forEach(function (s) {
      for (var i = 0; i < s.pts.length; i++) {
        s.pts[i][0] = s.pts[i][0] * k + dx;
        s.pts[i][1] = s.pts[i][1] * k + dy;
      }
      var part = by[s.g];
      if (!part) {
        part = by[s.g] = { strokes: [], sx: 0, sy: 0, n: 0 };
      }
      part.strokes.push(s.pts);
      for (var j = 0; j < s.pts.length; j++) {
        part.sx += s.pts[j][0]; part.sy += s.pts[j][1]; part.n += 1;
      }
    });

    /* In flight order: left to right across the whole composition, so the
       picture builds the way it is read rather than one drawing at a time.
       Where a part starts is its own direction out from the middle - the
       nose leaves to the left, the far array leaves up and right - which
       keeps the pieces from crossing each other on the way in. */
    parts = Object.keys(by).map(function (key) {
      var q = by[key];
      return { strokes: q.strokes, cx: q.sx / q.n, cy: q.sy / q.n, p: 1 };
    });
    parts.sort(function (a, b) { return a.cx - b.cx; });

    var mx = w / 2, my = h / 2;
    var far = SPREAD * Math.max(w, h);
    parts.forEach(function (q, i) {
      var vx = q.cx - mx, vy = q.cy - my;
      var d = Math.hypot(vx, vy) || 1;
      var reach = far * (0.55 + 0.75 * seeded(i * 3 + 1));
      q.dx = (vx / d) * reach;
      q.dy = (vy / d) * reach;
      q.rot = (seeded(i * 3 + 2) - 0.5) * 2 * SPIN * Math.PI / 180;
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

  /* One pass over every part at its current progress. A part at p = 1 is
     home, so after the last one lands this draws the finished picture and
     is not called again. */
  function render() {
    ctx.clearRect(0, 0, box.w, box.h);
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      var p = q.p;
      if (p <= 0) { continue; }
      /* Opaque well before it arrives: a piece still fading while it
         settles reads as a fault rather than as an entrance. */
      ctx.globalAlpha = p < 0.45 ? p / 0.45 : 1;
      var moved = p < 1;
      if (moved) {
        var back = 1 - p;
        ctx.save();
        ctx.translate(q.cx + q.dx * back, q.cy + q.dy * back);
        ctx.rotate(q.rot * back);
        ctx.translate(-q.cx, -q.cy);
      }
      ctx.beginPath();
      for (var j = 0; j < q.strokes.length; j++) {
        var pts = q.strokes[j];
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (var m = 1; m < pts.length; m++) { ctx.lineTo(pts[m][0], pts[m][1]); }
      }
      ctx.stroke();
      if (moved) { ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }

  function settle() {
    parts.forEach(function (q) { q.p = 1; });
    render();
  }

  /* ---- the run ------------------------------------------------------- */

  var done = false;

  function finish() {
    done = true;
    settle();
    canvas.setAttribute("data-done", "1");
  }

  function assemble() {
    parts.forEach(function (q) { q.p = 0; });
    render();

    var A = window.anime;
    if (A && A.animate) {
      A.animate(parts, {
        p: 1,
        duration: FLIGHT,
        delay: A.stagger ? A.stagger(STAGGER) : function (t, i) { return i * STAGGER; },
        /* A little past the mark and back: parts that stop dead look
           placed, parts that overshoot a hair look landed. */
        ease: "outBack(1.3)",
        onUpdate: render,
        onComplete: finish
      });
      return;
    }

    /* anime.js missing is not a reason to show nothing. */
    var t0 = 0, span = FLIGHT + STAGGER * parts.length;
    (function step(now) {
      if (!t0) { t0 = now; }
      var e = now - t0;
      parts.forEach(function (q, i) {
        var u = Math.max(0, Math.min(1, (e - i * STAGGER) / FLIGHT));
        q.p = 1 - Math.pow(1 - u, 3);
      });
      render();
      if (e < span) { window.requestAnimationFrame(step); } else { finish(); }
    }(0));
  }

  function start() {
    if (!size()) { return; }
    if (window.reducedMotion && window.reducedMotion()) { finish(); return; }
    window.setTimeout(assemble, HOLD);
  }

  /* On a resize the drawing is replaced rather than replayed: a second
     performance of it while someone drags a window edge is noise. */
  var resizing = null;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizing);
    resizing = window.setTimeout(function () {
      if (!size()) { return; }
      /* Mid-flight a resize re-places the parts and lets them carry on
         from the progress they had: replaying it from nothing while
         someone drags a window edge is noise. */
      render();
      if (done) { settle(); }
    }, 160);
  }, { passive: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
}());
