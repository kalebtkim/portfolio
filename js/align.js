/* The name sits on the same edge as the paragraph below it.

   Not the same box edge - the same ink. A glyph starts some way inside
   its own box (its left side bearing), and that distance belongs to the
   typeface, not to the layout: the K of Kaleb and the I of the sentence
   under it do not start at the same place inside their boxes. A margin
   written in em guesses at that distance and is wrong by whatever the
   browser resolved the font stack to - Segoe UI here, something else on
   a Mac, something else again where neither is installed.

   So measure it. The same string, the same computed font, drawn into a
   canvas that reports where the ink of the first character begins. The
   difference between the two is written to --optical and the stylesheet
   pulls the name across by that much. Runs once at load, again when the
   fonts resolve (a fallback and the real face have different bearings),
   and on resize, since the name's size is a clamp on the viewport. */
(function () {
  var ctx = null;

  function bearing(el, ch) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    var s = getComputedStyle(el);
    ctx.font = s.fontStyle + " " + s.fontWeight + " " + s.fontSize + " " + s.fontFamily;
    var m = ctx.measureText(ch);
    /* actualBoundingBoxLeft is positive to the left of the origin, so the
       distance from origin to first ink is its negation. */
    return -m.actualBoundingBoxLeft;
  }

  function first(el) { return (el.textContent || "").trim().charAt(0); }

  function align() {
    var name = document.querySelector(".name");
    var line = document.querySelector(".lede");
    if (!name || !line || !first(name) || !first(line)) return;
    var d = bearing(line, first(line)) - bearing(name, first(name));
    if (d === d && Math.abs(d) < 200) name.style.setProperty("--optical", d.toFixed(2) + "px");
  }

  align();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(align);
  var t;
  addEventListener("resize", function () { clearTimeout(t); t = setTimeout(align, 80); }, { passive: true });
})();
