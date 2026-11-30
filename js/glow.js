/* The dim light that follows the cursor over anything interactive.

   One listener on the document instead of one per element, so this keeps
   working for the project cards and index entries that render.js builds
   after this file has already run. CSS owns the look; all this does is
   report where the pointer is, in element coordinates.

   The report is made once a frame, not once an event. A mouse can deliver
   well over a hundred moves a second, and each one here measured the
   element and then wrote two custom properties that a radial gradient
   reads - a forced layout and a repaint apiece, several of them inside a
   single frame, all but the last thrown away. The newest position is kept
   and spent on the next frame instead, which is the only moment anything
   can come of it. */
(function () {
  "use strict";

  /* The top bar is not in this list on purpose: it is text only, with
     no lit panel behind it. */
  var SEL = ".index a, .btn, .spot-go";

  var pending = null, queued = false;

  function flush() {
    queued = false;
    var p = pending;
    pending = null;
    if (!p || !p.el.isConnected) { return; }
    var r = p.el.getBoundingClientRect();
    p.el.style.setProperty("--gx", (p.x - r.left) + "px");
    p.el.style.setProperty("--gy", (p.y - r.top) + "px");
  }

  document.addEventListener("pointermove", function (e) {
    var el = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!el) { return; }
    pending = { el: el, x: e.clientX, y: e.clientY };
    if (queued) { return; }
    queued = true;
    window.requestAnimationFrame(flush);
  }, { passive: true });
}());
