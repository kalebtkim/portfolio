/* One page, so the bar has to answer two questions the browser used to
   answer for it: which section is on screen, and whether there is anything
   above you to go back to.

   Both are answered from an IntersectionObserver rather than from a scroll
   handler. A scroll handler runs on every scroll event and measures the
   page each time; this runs only when a section actually crosses the line,
   which on a page this length is a handful of times in a session. */
(function () {
  "use strict";

  var bar = document.querySelector(".bar");
  var top = document.querySelector(".totop");
  var links = [].slice.call(document.querySelectorAll(".nav a[href^='#']"));
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

  var sections = Object.keys(byId)
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  /* which section the reader is in */
  if (sections.length && "IntersectionObserver" in window) {
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.intersectionRatio; });
      var best = null, score = 0;
      Object.keys(seen).forEach(function (id) {
        if (seen[id] > score) { score = seen[id]; best = id; }
      });
      links.forEach(function (a) { a.removeAttribute("aria-current"); });
      if (best && score > 0.08 && byId[best]) {
        byId[best].setAttribute("aria-current", "true");
      }
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1], rootMargin: "-20% 0px -40% 0px" });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* The bar's rule and the way back up both answer one question: has the
     reader left the top of the page? A sentinel a few hundred pixels tall,
     pinned at the very top, answers it on any page - the home page has a
     hero to watch, the write-ups page does not. */
  if ("IntersectionObserver" in window) {
    var mark = document.createElement("div");
    mark.setAttribute("aria-hidden", "true");
    mark.style.cssText = "position:absolute;top:0;left:0;width:1px;height:320px;" +
      "pointer-events:none;visibility:hidden";
    document.body.appendChild(mark);
    var io2 = new IntersectionObserver(function (entries) {
      var up = entries[0].isIntersecting;
      if (bar) { bar.setAttribute("data-scrolled", up ? "0" : "1"); }
      if (top) { top.setAttribute("data-on", up ? "0" : "1"); }
    }, { threshold: [0] });
    io2.observe(mark);
  }

  /* A hash in the address bar after clicking the bar is noise on a page
     that is all one document, and it breaks the back button into a list of
     scroll positions. The scroll is done here and the hash left alone.

     Contact is the exception. It is not a section - it is the line under
     the opening paragraph - and scrolling to a thing already on screen
     looks like a broken link. So: point at it, and only move the page if
     it is not already in view. */
  function flag(el) {
    el.classList.remove("flag");
    void el.offsetWidth;          /* restart the animation */
    el.classList.add("flag");
  }

  function go(e, href) {
    var el = document.querySelector(href);
    if (!el) { return; }
    e.preventDefault();
    var slow = window.reducedMotion && window.reducedMotion();
    var r = el.getBoundingClientRect();
    var seen = r.top >= 60 && r.bottom <= window.innerHeight - 8;
    if (el.classList.contains("reach")) {
      if (!seen) {
        window.scrollTo({ top: 0, behavior: slow ? "auto" : "smooth" });
      }
      window.setTimeout(function () { flag(el); }, seen ? 0 : 420);
      return;
    }
    el.scrollIntoView({ behavior: slow ? "auto" : "smooth", block: "start" });
  }
  links.forEach(function (a) {
    a.addEventListener("click", function (e) { go(e, a.getAttribute("href")); });
  });
  [].slice.call(document.querySelectorAll("a[href='#top']")).forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var slow = window.reducedMotion && window.reducedMotion();
      window.scrollTo({ top: 0, behavior: slow ? "auto" : "smooth" });
    });
  });
}());
