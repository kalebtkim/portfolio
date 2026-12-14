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

  var SHOWN = 1;          /* groups visible before the button is pressed */

  /* Consecutive posts at the same place are one entry, not two rows that
     repeat the mark and the name between them. The first post shows; the
     rest of them unfold under it with the rest of the list. */
  function group(items, get) {
    var out = [];
    items.forEach(function (r) {
      var v = get(r);
      var last = out[out.length - 1];
      if (last && last.who === v.who && last.mark === r.mark) {
        last.roles.push({ sub: v.sub, when: r.when });
      } else {
        out.push({ who: v.who, mark: r.mark, roles: [{ sub: v.sub, when: r.when }] });
      }
    });
    return out;
  }

  function role(r, folded) {
    var body = '<span class="sub">' + esc(r.sub) + "</span>" +
      '<span class="when">' + esc(r.when) + "</span>";
    /* A folded thing gets a bare wrapper of its own. The box the fold
       collapses must carry no padding or border itself - those are not
       clipped by a zero-height row, and three folded entries were
       showing as 23px slivers: 11 and 11 of padding and a 1px rule. */
    return folded
      ? '<div class="role fold"><div class="fold-in">' +
        '<div class="role-in">' + body + "</div></div></div>"
      : '<div class="role">' + body + "</div>";
  }

  function rows(id, items, get) {
    var el = document.getElementById(id);
    if (!el) { return; }
    var groups = group(items, get);

    el.innerHTML = groups.map(function (g, i) {
      /* The head is the name over the first post, with that post's date
         standing between the two lines; the mark is centred on the head.
         Later posts at the same place run under it, each with its own date. */
      var first = g.roles[0];
      var rest = g.roles.slice(1);
      var inner = '<img src="' + esc(g.mark) + '" alt="" width="96" height="32">' +
        '<div class="grp-head"><span class="who">' + esc(g.who) + "</span>" +
        '<span class="sub">' + esc(first.sub) + "</span>" +
        '<span class="when">' + esc(first.when) + "</span></div>" +
        (rest.length
          ? '<div class="grp-rest">' +
            rest.map(function (r) { return role(r, true); }).join("") + "</div>"
          : "");
      return i < SHOWN
        ? '<li class="grp"><div class="grp-in">' + inner + "</div></li>"
        : '<li class="grp fold"><div class="fold-in">' +
          '<div class="grp-in">' + inner + "</div></div></li>";
    }).join("");

    var btn = document.querySelector('.more[data-for="' + id + '"]');
    var folds = el.querySelectorAll(".fold").length;
    if (!btn || !folds) { return; }
    var open = false;
    btn.hidden = false;
    /* The caret points down to open and up to close; CSS turns it over.
       Nothing here reads, so the button carries its own label for a
       screen reader and aria-expanded says which way it is. */
    btn.innerHTML =
      '<svg viewBox="0 0 15 15" fill="none" aria-hidden="true">' +
      '<path d="M2.5 5.5 L7.5 10.5 L12.5 5.5" stroke="currentColor" ' +
      'stroke-width="1.1" stroke-linecap="butt" stroke-linejoin="miter"/></svg>';
    btn.setAttribute("aria-label", "Show the rest");
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () {
      open = !open;
      /* One class on the list; the folds are CSS from there, so opening
         four of them is one style change rather than four. */
      el.classList.toggle("open", open);
      btn.setAttribute("aria-label", open ? "Show fewer" : "Show the rest");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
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
