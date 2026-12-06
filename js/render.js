/* Everything on the page that comes from js/content.js.

   The markup in index.html is the skeleton - sections, headings, the
   containers - and this fills them. One place holds the facts, so a new
   job or a new project is one edit in content.js and nowhere else. */
(function () {
  "use strict";

  var S = window.SITE;
  if (!S) { return; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function icon(name) {
    if (name === "mail") {
      return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true">' +
        '<rect x="1.2" y="3.2" width="13.6" height="9.6" rx="1"/><path d="M1.6 4.2 8 8.8l6.4-4.6"/></svg>';
    }
    if (name === "pin") {
      return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true">' +
        '<path d="M8 14.2s4.6-4.3 4.6-7.6A4.6 4.6 0 0 0 3.4 6.6C3.4 9.9 8 14.2 8 14.2Z"/>' +
        '<circle cx="8" cy="6.5" r="1.7"/></svg>';
    }
    return "";
  }

  /* ---- the contact line ------------------------------------------- */

  function reach() {
    var out = [];
    if (S.email) {
      out.push('<a class="seg" href="mailto:' + esc(S.email) + '">' + icon("mail") +
        "<span>" + esc(S.email) + "</span></a>");
    }
    (S.links || []).forEach(function (l) {
      var mark = l[3]
        ? '<img src="' + esc(l[3]) + '" alt="" width="14" height="14">'
        : "";
      out.push('<a class="seg" href="' + esc(l[2]) + '" target="_blank" rel="noopener">' +
        mark + "<span>" + esc(l[1]) + "</span></a>");
    });
    if (S.location) {
      out.push('<span class="seg">' + icon("pin") + "<span>" + esc(S.location) + "</span></span>");
    }
    var html = out.join("");
    ["reach", "reach2"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.innerHTML = html; }
    });
  }

  /* ---- experience and education ------------------------------------ */

  var SHOWN = 1;          /* rows visible before the button is pressed */

  function rows(id, items, get) {
    var el = document.getElementById(id);
    if (!el) { return; }
    var prev = null;
    el.innerHTML = items.map(function (r, i) {
      var v = get(r);
      var same = v.who === prev;
      prev = v.who;
      return "<li class=\"" + (same ? "same" : "") + "\"" +
        (i < SHOWN ? "" : " hidden") + ">" +
        '<img src="' + esc(r.mark) + '" alt="" width="26" height="26">' +
        "<span><span class=\"who\">" + esc(v.who) + "</span>" +
        '<span class="sub">' + esc(v.sub) + "</span></span>" +
        '<span class="when">' + esc(r.when) + "</span></li>";
    }).join("");

    var btn = document.querySelector('.more[data-for="' + id + '"]');
    if (!btn || items.length <= SHOWN) { return; }
    var open = false;
    function label() {
      btn.textContent = open ? "See less" : "See " + (items.length - SHOWN) + " more";
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    btn.hidden = false;
    label();
    btn.addEventListener("click", function () {
      open = !open;
      [].forEach.call(el.children, function (li, i) {
        li.hidden = !open && i >= SHOWN;
      });
      label();
    });
  }

  /* ---- projects ----------------------------------------------------- */

  function projects() {
    var el = document.getElementById("project-list");
    if (!el) { return; }
    var list = S.projects || [];
    el.innerHTML = list.map(function (p) {
      var title = p.title || p.name;
      var blurb = p.blurb ||
        String(p.body || "").trim().split(/\n\s*\n/)[0].split(/(?<=\.)\s/)[0];
      var stack = String(p.stack || "").split(",").map(function (t) {
        return t.trim();
      }).filter(Boolean).join(", ");
      return "<li><a class=\"row\" href=\"projects.html#" + esc(p.id || slug(title)) + "\">" +
        "<h3>" + esc(title) + "</h3>" +
        '<span class="blurb">' + esc(blurb) + "</span>" +
        '<span class="go" aria-hidden="true"></span>' +
        (stack ? '<span class="stack">' + esc(stack) + "</span>" : "") +
        "</a></li>";
    }).join("");
  }

  reach();
  rows("experience", S.experience || [], function (r) {
    return { who: r.org, sub: r.role };
  });
  rows("education", S.education || [], function (r) {
    return { who: r.school, sub: r.line };
  });
  projects();
}());
