/* Text decodes out of flickering glyphs when a page opens.

   After ascii.rest's "scramble" piece (MIT), with the timings pulled in
   hard: the original holds each phrase for seconds, which is right for a
   piece you sit and watch and wrong for a page someone came to read.
   Everything here is settled inside half a second.

   Three things keep it from moving the page, which matters more here than
   in the original because that piece runs in a monospace grid and this
   runs in Inter.

   Only text nodes are touched, never markup, so links, logos and the
   buttons render.js wired up are left alone.

   Spaces are never replaced, so every word keeps its length and its
   boundaries and no word can jump to another line and back.

   And a character is replaced by a glyph of about the same width, not by
   any glyph. In a proportional face that is the whole problem: measured
   in this page's own font, a string that sets 282px of real text sets
   341px as hashes and 165px as exclamation marks, so substituting freely
   rewraps every line on every frame. Each character's replacements are
   chosen from the few glyphs nearest it in advance width, which holds the
   line within a pixel or so while still flickering.

   Whoever asked not to see motion gets the page as it is, immediately. */
(function () {
  "use strict";

  /* The piece's own glyphs less the hyphen, the slash and the backslash.
     Those three are break opportunities: dropped into the middle of a
     word they let the browser break a line there, which rewrapped a
     paragraph onto an extra line no matter how wide the window was - the
     giveaway that it was never a question of width. For the same reason a
     break opportunity already in the text is left alone rather than
     scrambled away, since removing one moves a line just as surely. */
  var GLYPHS = "!<>_[]{}=+*^?#%&$@0123456789abcdefxyz".split("");
  var BREAKS = /[-\/\\\u00ad\u2010-\u2014]/;

  var STAGGER = 20;   /* ms between one node starting and the next */
  var SPREAD = 570;   /* ms by which the last node may be held back */
  var SETTLE = 590;   /* ms a node takes to resolve, left to right */
  var PER_CHAR = 19;  /* ms per character of the string */
  var FLOOR = 335;    /* ms a node takes however short it is */
  var NEAR = 5;       /* how many near-width glyphs a character may use */

  if (window.reducedMotion && window.reducedMotion()) { return; }

  /* Widths come from a canvas rather than the document: measureText costs
     no layout, and the answer is cached per font and per character, so a
     page of a few thousand characters measures a few dozen things. */
  var ctx = document.createElement("canvas").getContext("2d");
  var books = {};

  function book(font) {
    if (books[font]) { return books[font]; }
    ctx.font = font;
    var widths = GLYPHS.map(function (g) { return ctx.measureText(g).width; });
    books[font] = { widths: widths, near: {}, w: {} };
    return books[font];
  }

  function width(bk, font, ch) {
    if (bk.w[ch] === undefined) {
      ctx.font = font;
      bk.w[ch] = ctx.measureText(ch).width;
    }
    return bk.w[ch];
  }

  /* The glyphs nearest this character in advance width, each with how far
     it misses by and in which direction, nearest first. */
  function nearest(font, ch) {
    var bk = book(font);
    if (bk.near[ch]) { return bk.near[ch]; }
    var w = width(bk, font, ch);
    bk.near[ch] = GLYPHS.map(function (g, i) {
      return { g: g, d: bk.widths[i] - w };
    }).sort(function (a, b) {
      return Math.abs(a.d) - Math.abs(b.d);
    }).slice(0, NEAR);
    return bk.near[ch];
  }

  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CANVAS: 1 };

  function collect() {
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!/\S/.test(n.nodeValue)) { return NodeFilter.FILTER_REJECT; }
        var p = n.parentNode;
        if (!p || SKIP[p.nodeName] || !p.closest ||
            p.closest(".sr, [aria-hidden='true']")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var out = [], n;
    while ((n = walk.nextNode())) { out.push(n); }
    return out;
  }

  /* Only text that sets on one line is scrambled.

     Wrapped prose cannot be done this way at all, and the reason is worth
     writing down: line breaking measures each word, and a set of three
     dozen glyphs has nothing near enough to cancel the width error inside
     a short word - "the" came out 0.44px wide and "Substitution" 2.75px,
     against a tolerance that needed to be hundredths. Carrying the error
     between words does not help, because no running total is what the
     browser consults when it decides where to break. One paragraph picked
     up a whole extra line and pushed everything below it down the page.

     A single line has no such problem: there is nothing for it to break
     onto. Its parent's height is pinned for the duration anyway, so even
     if a line did want to turn over, the page cannot move.

     Everything longer fades in instead, which is no loss - body copy that
     flickers is the part that would actually get in the way of reading. */
  var items = [], fades = [];

  collect().forEach(function (node) {
    var el = node.parentElement;
    if (!el) { return; }
    var rg = document.createRange();
    rg.selectNodeContents(node);
    var cs = getComputedStyle(el);
    if (rg.getClientRects().length === 1 && node.nodeValue.trim().length <= 120) {
      items.push({
        node: node, el: el, text: node.nodeValue,
        top: el.getBoundingClientRect().top,
        height: el.getBoundingClientRect().height,
        font: cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily
      });
    } else if (fades.indexOf(el) === -1) {
      fades.push(el);
    }
  });

  if (!items.length && !fades.length) { return; }

  fades.forEach(function (el, i) {
    el.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 620, delay: Math.min(i * 72, 550),
        easing: "cubic-bezier(.33,.9,.36,1)", fill: "backwards" });
  });

  items.sort(function (a, b) { return a.top - b.top; });

  items.forEach(function (it, i) {
    it.el.style.height = it.height + "px";
    it.el.style.overflow = "hidden";
    it.start = Math.min(i * STAGGER, SPREAD);
    /* The floor matters as much as the ceiling: at a flat rate per
       character a five-letter label was done in seventy milliseconds and
       never read as anything at all. */
    it.span = Math.min(SETTLE, Math.max(FLOOR, it.text.length * PER_CHAR));
    it.done = false;
  });

  function hash(a) {
    var h = Math.imul(a ^ 0x27d4eb2d, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca77);
    return (h ^ (h >>> 13)) >>> 0;
  }

  /* Nearest-width per character is not enough on its own: each one still
     misses by a fraction, the misses point the same way often enough, and
     a few words along the line the total is wide enough to push the last
     word onto the next one - which moved a paragraph by a full line
     height, and everything under it with it.

     So the running error is carried and spent: at each character the
     glyph chosen is one that brings the total back toward zero, picked by
     hash among those that get close enough, so it still flickers. The
     error resets at every space, which bounds it inside each word - and
     words are what line breaking actually measures. */
  var TOL = 0.5;    /* px of running error worth correcting for */
  var EXACT = 0.08; /* px a finished word may differ from its real width */

  function noisy(it, cut, tick) {
    var s = it.text, out = "", err = 0;
    for (var c = 0; c < s.length; c++) {
      var ch = s[c];
      if (/\s/.test(ch) || BREAKS.test(ch)) { out += ch; continue; }
      if (c < cut) { out += ch; continue; }

      var pick = nearest(it.font, ch);
      var ends = c + 1 >= s.length || /\s/.test(s[c + 1]);
      var chosen = null, j, d;

      if (ends) {
        /* Last character of the word, so whatever error is left has to go
           here: the best cancellation on offer, and if none of them can
           bring the running total within a rounding error, the character
           itself, which contributes nothing and leaves the total for the
           next word to absorb.

           The error is deliberately not cleared at a space. Clearing it
           threw away whatever each word could not absorb, which let the
           leftovers walk one way across forty words until a paragraph's
           last word crossed the wrap and the paragraph took another line.
           Carried instead, it is corrected continuously and the whole
           node stays within a fraction of a pixel of its real width. */
        for (j = 0; j < pick.length; j++) {
          d = Math.abs(err + pick[j].d);
          if (!chosen || d < Math.abs(err + chosen.d)) { chosen = pick[j]; }
        }
        if (!chosen || Math.abs(err + chosen.d) > EXACT) { out += ch; continue; }
      } else {
        var fits = [];
        for (j = 0; j < pick.length; j++) {
          if (Math.abs(err + pick[j].d) <= TOL) { fits.push(pick[j]); }
        }
        chosen = fits.length
          ? fits[hash(c ^ Math.imul(tick + 1, 0x45d9f3b)) % fits.length]
          : pick[0];
      }
      err += chosen.d;
      out += chosen.g;
    }
    return out;
  }

  var t0 = 0, live = items.length;

  function frame(now) {
    if (!t0) { t0 = now; }
    var ms = now - t0;
    var tick = Math.floor(ms / 50);          /* glyphs change ~20 times a second */

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.done) { continue; }
      var at = ms - it.start;
      if (at < 0) { continue; }               /* already showing noise */
      if (at >= it.span) {
        it.node.nodeValue = it.text;
        it.el.style.height = ""; it.el.style.overflow = "";
        it.done = true; live--; continue;
      }
      it.node.nodeValue = noisy(it, (at / it.span) * it.text.length, tick + i);
    }

    if (live > 0) { window.requestAnimationFrame(frame); }
  }

  try {
    /* Noise before the first frame, or a line would read correctly and
       then break apart, which is the wrong way round. */
    items.forEach(function (it) { it.node.nodeValue = noisy(it, 0, 0); });
    window.requestAnimationFrame(frame);
  } catch (e) {
    items.forEach(function (it) {
      it.node.nodeValue = it.text;
      it.el.style.height = ""; it.el.style.overflow = "";
    });
  }
}());
