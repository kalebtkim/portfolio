/* The drawing that condenses out of dust.

   Two line drawings - the ISS and an F-35 - made of about fifteen
   thousand points, every one of which is its own particle. Each starts
   scattered off its mark and travels to it; a line is only drawn once its
   own points have mostly arrived, so what you see is a cloud that sorts
   itself into hardware rather than parts being flown into place.

   The crossfade is the whole trick. A polyline through scattered points
   is a scribble, so while a stroke is in flight its points are drawn as
   dots and nothing joins them. Past about seven tenths of the way the
   line begins to fade in over them and the dots fade out, so the stroke
   resolves rather than snapping on.

   Nothing is random per load. A particle's direction, its distance and
   the delay before it leaves all come from its own index, so the same
   speck flies the same path every time and a relayout mid-flight does not
   re-deal the animation. The sweep is left to right across the whole
   composition: a point's delay is set by where it ends up, not by which
   drawing it belongs to, so the two build as one picture.

   This clears and redraws every frame, which the pen it replaced never
   did. The cost is bounded - fifteen thousand points a frame for under
   two seconds - and when the last one lands the canvas is a still image
   again, drawn once and left alone. */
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
  var FLIGHT = 720;          /* one particle's own flight, in ms */
  var SWEEP = 620;           /* left edge to right edge, in ms */
  var HOLD = 140;            /* a beat before the first particle leaves */
  var SCATTER = 0.085;       /* how far a particle starts out, of the long side */
  var DOT = 0.9;             /* css px, a particle still in flight */
  var JOIN = 0.70;           /* where the line starts to come up under them */

  var canvas = document.getElementById("artwork");
  if (!canvas) { return; }
  var ctx = canvas.getContext("2d");


  var flock = [];            /* every stroke, with its particles' starts */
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
    flock = [];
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
        return { pts: out };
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

    all.forEach(function (s) {
      for (var i = 0; i < s.pts.length; i++) {
        s.pts[i][0] = s.pts[i][0] * k + dx;
        s.pts[i][1] = s.pts[i][1] * k + dy;
      }
    });

    /* Every point becomes a particle: a direction out from where it
       lands, a distance, and a delay set by how far right it ends up, so
       the cloud resolves across the frame from left to right. All three
       come from the point's own index - nothing is drawn per load, so a
       relayout mid-flight finds every speck on the path it was already
       on. */
    var reach = SCATTER * Math.max(w, h);
    var span = (hi[0] - lo[0]) * k || 1;
    var left = lo[0] * k + dx;
    var n = 0;

    flock = all.map(function (s, si) {
      var pts = s.pts;
      var m = pts.length;
      var sx = new Float32Array(m), sy = new Float32Array(m);
      var delay = new Float32Array(m);
      for (var i = 0; i < m; i++) {
        var r1 = seeded(n * 2 + 1), r2 = seeded(n * 2 + 2);
        n += 1;
        var ang = r1 * Math.PI * 2;
        /* square-rooted so the specks spread evenly over the disc rather
           than bunching at its middle */
        var d = reach * (0.25 + 0.75 * Math.sqrt(r2));
        sx[i] = pts[i][0] + Math.cos(ang) * d;
        sy[i] = pts[i][1] + Math.sin(ang) * d;
        delay[i] = ((pts[i][0] - left) / span) * SWEEP + (r1 - 0.5) * 90;
      }
      return { pts: pts, sx: sx, sy: sy, delay: delay, mid: 0 };
    });

    flock.forEach(function (f) {
      var t = 0;
      for (var i = 0; i < f.delay.length; i++) { t += f.delay[i]; }
      f.mid = t / f.delay.length;      /* when this stroke is mostly home */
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

  var TOTAL = 0;             /* set once the flock is built */

  function ease(u) {
    /* out-cubic: quick away, long settle, which is what makes a speck
       look like it is arriving rather than being placed */
    var v = 1 - u;
    return 1 - v * v * v;
  }

  function fade(u, a, b) {
    if (u <= a) { return 0; }
    if (u >= b) { return 1; }
    return (u - a) / (b - a);
  }

  /* One pass at elapsed time `e`. Strokes whose particles are all home
     take the fast path and are stroked straight from their own points. */
  function render(e) {
    ctx.clearRect(0, 0, box.w, box.h);

    var dots = [];           /* collected, so every speck is one fill */
    for (var si = 0; si < flock.length; si++) {
      var f = flock[si];
      var pts = f.pts, m = pts.length;
      var u0 = (e - f.mid) / FLIGHT;

      if (u0 >= 1) {                       /* home: stroke it as it is */
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (var j = 1; j < m; j++) { ctx.lineTo(pts[j][0], pts[j][1]); }
        ctx.stroke();
        continue;
      }
      if (u0 <= -0.4) { continue; }        /* not yet left */

      /* The line comes up under the specks as they land, and they fade
         out from under it - a polyline through scattered points is a
         scribble, so nothing joins them until they are nearly there. */
      var lineA = fade(u0, JOIN, 1);
      var dotA = Math.min(fade(u0, -0.35, 0.05), 1 - fade(u0, JOIN - 0.1, 0.98));

      if (lineA > 0.004) {
        ctx.globalAlpha = lineA;
        ctx.beginPath();
        for (var p = 0; p < m; p++) {
          var up = ease(Math.max(0, Math.min(1, (e - f.delay[p]) / FLIGHT)));
          var x = f.sx[p] + (pts[p][0] - f.sx[p]) * up;
          var y = f.sy[p] + (pts[p][1] - f.sy[p]) * up;
          if (p) { ctx.lineTo(x, y); } else { ctx.moveTo(x, y); }
        }
        ctx.stroke();
      }
      if (dotA > 0.01) {
        for (var q = 0; q < m; q++) {
          var uq = ease(Math.max(0, Math.min(1, (e - f.delay[q]) / FLIGHT)));
          dots.push(f.sx[q] + (pts[q][0] - f.sx[q]) * uq,
                    f.sy[q] + (pts[q][1] - f.sy[q]) * uq, dotA);
        }
      }
    }

    /* The specks, batched by opacity into a handful of fills rather than
       fifteen thousand. */
    if (dots.length) {
      var bucket = {};
      for (var d = 0; d < dots.length; d += 3) {
        var key = Math.round(dots[d + 2] * 12);
        (bucket[key] || (bucket[key] = [])).push(dots[d], dots[d + 1]);
      }
      ctx.fillStyle = INK;
      for (var kk in bucket) {
        var arr = bucket[kk];
        ctx.globalAlpha = (kk / 12) * 0.85;
        for (var z = 0; z < arr.length; z += 2) {
          ctx.fillRect(arr[z] - DOT / 2, arr[z + 1] - DOT / 2, DOT, DOT);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function settle() {
    ctx.clearRect(0, 0, box.w, box.h);
    ctx.globalAlpha = 1;
    for (var i = 0; i < flock.length; i++) {
      var pts = flock[i].pts;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var j = 1; j < pts.length; j++) { ctx.lineTo(pts[j][0], pts[j][1]); }
      ctx.stroke();
    }
  }

  /* ---- the run ------------------------------------------------------- */

  var done = false;
  var clock = null;

  function finish() {
    done = true;
    clock = null;
    settle();
    canvas.setAttribute("data-done", "1");
  }

  function assemble() {
    TOTAL = SWEEP + FLIGHT + 140;
    clock = { e: 0 };
    var A = window.anime;
    if (A && A.animate) {
      A.animate(clock, {
        e: TOTAL,
        duration: TOTAL,
        ease: "linear",         /* the easing lives per particle, not here */
        onUpdate: function () { render(clock.e); },
        onComplete: finish
      });
      return;
    }
    var t0 = 0;
    (function step(now) {
      if (!t0) { t0 = now; }
      var e = now - t0;
      render(e);
      if (e < TOTAL) { window.requestAnimationFrame(step); } else { finish(); }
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
      /* Mid-flight a resize re-places every particle and lets the clock
         carry on: replaying it from nothing while someone drags a window
         edge is noise. */
      if (done || !clock) { settle(); } else { render(clock.e); }
    }, 160);
  }, { passive: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
}());
