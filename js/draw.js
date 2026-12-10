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
   re-deal the animation. Departures are scattered in time rather than
   swept across the frame - both drawings resolve together out of their
   own noise, which is what a thing coming into being looks like, where a
   wipe looks like a slide transition.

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
  var FLIGHT = 820;          /* one particle's own flight, in ms */
  var SCATTER_MS = 380;      /* how spread out in time the departures are */
  var HOLD = 140;            /* a beat before the first particle leaves */
  var SCATTER = 0.10;        /* how far a particle starts out, of the long side */
  var SWIRL = 0.26;          /* radians a particle's path curves through */
  var TRAIL = 85;            /* ms of travel drawn behind each particle */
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
    var pad = 2;
    var n = 0;

    flock = all.map(function (s) {
      var pts = s.pts;
      var m = pts.length;
      /* The offset from where it lands, not an absolute start: the swirl
         below turns this vector, and a vector is the thing to turn. */
      var ox = new Float32Array(m), oy = new Float32Array(m);
      var delay = new Float32Array(m), spin = new Float32Array(m);
      for (var i = 0; i < m; i++) {
        var r1 = seeded(n * 3 + 1), r2 = seeded(n * 3 + 2), r3 = seeded(n * 3 + 3);
        n += 1;
        var ang = r1 * Math.PI * 2;
        /* square-rooted so the specks spread evenly over the disc rather
           than bunching at its middle */
        var d = reach * (0.3 + 0.7 * Math.sqrt(r2));
        var vx = Math.cos(ang) * d, vy = Math.sin(ang) * d;
        /* Reflected back inside the canvas when it would start off it.
           The canvas is cut tight around the finished composition, so an
           outward scatter put whole runs of particles past the edge where
           they were clipped - they appeared out of nowhere partway in
           rather than flying. Reflecting keeps the distance and loses the
           cliff. */
        if (pts[i][0] + vx < pad || pts[i][0] + vx > w - pad) { vx = -vx; }
        if (pts[i][1] + vy < pad || pts[i][1] + vy > h - pad) { vy = -vy; }
        ox[i] = vx; oy[i] = vy;
        /* A little curve each way, not a lot one way. Turning them all
           through a radian in the same direction made the whole cloud one
           rotation, and with a delay that ran with x on top of it the
           thing read as a spiral wiping across the frame. A quarter of a
           radian, signed either way, is a drift rather than a vortex. */
        spin[i] = (r3 < 0.5 ? -1 : 1) * SWIRL * (0.5 + r3);
        /* Departure times are scattered, not swept. Tying the delay to
           where a point sits made the drawing resolve left to right like
           a wipe; scattered, the whole thing settles at once out of its
           own noise. */
        delay[i] = r1 * SCATTER_MS;
      }
      return { pts: pts, ox: ox, oy: oy, spin: spin, delay: delay, mid: 0 };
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
    /* out-quart: away fast, then a long shallow approach. Straight-line
       travel at a constant rate is what read as mechanical; most of a
       natural arrival is the last tenth of the distance taking a third
       of the time. */
    var v = 1 - u;
    return 1 - v * v * v * v;
  }

  function fade(u, a, b) {
    if (u <= a) { return 0; }
    if (u >= b) { return 1; }
    return (u - a) / (b - a);
  }

  /* Where particle p of stroke f is at time t.

     The offset does not shrink in a straight line - it turns as it
     shrinks, through an angle of its own that decays as it closes, so
     the particle comes in on an arc and straightens out as it lands
     rather than sliding down a radius. */
  var _p = [0, 0];
  function at(f, p, t) {
    var u = (t - f.delay[p]) / FLIGHT;
    u = u < 0 ? 0 : (u > 1 ? 1 : u);
    var e = ease(u);
    var back = 1 - e;
    var ang = f.spin[p] * back * back;
    var c = Math.cos(ang), s2 = Math.sin(ang);
    var vx = f.ox[p], vy = f.oy[p];
    _p[0] = f.pts[p][0] + (vx * c - vy * s2) * back;
    _p[1] = f.pts[p][1] + (vx * s2 + vy * c) * back;
    return e;
  }

  /* One pass at elapsed time `e`. Strokes whose particles are all home
     take the fast path and are stroked straight from their own points. */
  function render(e) {
    ctx.clearRect(0, 0, box.w, box.h);

    /* Trails, bucketed by opacity: a speck drawn as the short piece of
       path it has just covered rather than as a dot. That is most of what
       makes it read as something streaming into place instead of a field
       of dots being nudged. */
    var lanes = [];
    for (var z = 0; z < 8; z++) { lanes.push([]); }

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
      if (u0 <= -0.55) { continue; }        /* not yet left */

      var lineA = fade(u0, JOIN, 1);
      var trailA = Math.min(fade(u0, -0.5, -0.1), 1 - fade(u0, JOIN - 0.05, 0.99));

      if (lineA > 0.004) {
        ctx.globalAlpha = lineA;
        ctx.beginPath();
        for (var p = 0; p < m; p++) {
          at(f, p, e);
          if (p) { ctx.lineTo(_p[0], _p[1]); } else { ctx.moveTo(_p[0], _p[1]); }
        }
        ctx.stroke();
      }
      if (trailA > 0.012) {
        var lane = lanes[Math.min(7, Math.floor(trailA * 8))];
        /* Every other particle on a long stroke. At fifteen thousand
           trails the frame went over budget on a desktop, and at seven
           thousand the cloud is no thinner to look at - the points of a
           long polyline sit close enough that every second one covers the
           same ground. Short strokes keep all of theirs, where every
           speck counts. */
        var step = m > 10 ? 2 : 1;
        for (var q = 0; q < m; q += step) {
          var u = at(f, q, e);
          if (u >= 1) { continue; }         /* landed: the line has it now */
          var nx = _p[0], ny = _p[1];
          at(f, q, e - TRAIL);
          lane.push(_p[0], _p[1], nx, ny);
        }
      }
    }

    for (var li = 0; li < lanes.length; li++) {
      var arr = lanes[li];
      if (!arr.length) { continue; }
      /* Under the weight of the finished line, never over it: the
         trails are what is arriving, not what is there. */
      ctx.globalAlpha = ((li + 0.5) / 8) * 0.55;
      ctx.beginPath();
      for (var t2 = 0; t2 < arr.length; t2 += 4) {
        ctx.moveTo(arr[t2], arr[t2 + 1]);
        ctx.lineTo(arr[t2 + 2], arr[t2 + 3]);
      }
      ctx.stroke();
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
    TOTAL = SCATTER_MS + FLIGHT + 140;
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
