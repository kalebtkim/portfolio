/* The project pages.

   projects.html#<id> shows one project; with no hash it shows an index of
   all of them. Each project is one entry in js/content.js. */
(function () {
  "use strict";

  var S = window.SITE;
  var host = document.getElementById("projects");
  if (!S || !host) { return; }

  var list = S.projects || [];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/F\u00b4/g, "F\u2060\u00b4");   /* keep the acute on the F when a line breaks */
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function titleOf(p) { return p.title || p.name; }
  function idOf(p) { return p.id || slug(titleOf(p)); }
  function num(i) { return (i < 9 ? "0" : "") + (i + 1); }

  /* ---- code blocks ------------------------------------------------- */

  /* A very small highlighter: comments, a few keywords, numbers. */
  var KW = {
    cpp: /\b(void|bool|double|int|auto|const|return|if|for|while|class|struct|enum|private|public|constexpr|inline|using|namespace|template|static|nullptr|true|false|Vec3|Quat)\b/g,
    bash: /\b(sudo|apt-get|install|export|cd|mkdir|make|bash|source|git|clone|if|then|fi)\b/g,
    xml: /(?!)/g,
    text: /(?!)/g
  };

  function hl(src, lang) {
    var kw = KW[lang] || KW.cpp;
    return src.split("\n").map(function (line) {
      var cut = -1;
      ["//", "<!--"].forEach(function (m) {
        var i = line.indexOf(m);
        if (i >= 0 && (cut < 0 || i < cut)) { cut = i; }
      });
      if (lang === "bash") {
        var h = line.search(/(^|\s)#/);
        if (h >= 0) { h = line.indexOf("#", h); if (cut < 0 || h < cut) { cut = h; } }
      }
      var code = cut < 0 ? line : line.slice(0, cut);
      var cm = cut < 0 ? "" : line.slice(cut);
      code = esc(code)
        .replace(kw, '<span class="k">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?(?:e-?\d+)?)\b/g, '<span class="n">$1</span>');
      return code + (cm ? '<span class="c">' + esc(cm) + "</span>" : "");
    }).join("\n");
  }

  function code(blocks) {
    return (blocks || []).map(function (c) {
      return '<figure class="pj-code"><figcaption>' + esc(c.file) + "</figcaption>" +
        "<pre><code>" + hl(String(c.text || ""), c.lang) + "</code></pre></figure>";
    }).join("");
  }

  /* ---- one project -------------------------------------------------- */

  function one(i) {
    var p = list[i];
    var prev = list[(i + list.length - 1) % list.length];
    var next = list[(i + 1) % list.length];

    var stack = String(p.stack || "").split(",").map(function (t) {
      return t.trim();
    }).filter(Boolean);

    var links = (p.links || []).map(function (l) {
      return '<a class="btn" href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + "</a>";
    }).join("");

    var spec = '<div><dt>Status</dt><dd>' + esc(p.tag || "") + "</dd></div>" +
      (p.when ? "<div><dt>When</dt><dd>" + esc(p.when) + "</dd></div>" : "") +
      "<div><dt>Stack</dt><dd><ul>" + stack.map(function (t) {
        return "<li>" + esc(t) + "</li>";
      }).join("") + "</ul></dd></div>" +
      (links ? "<div><dt>Code</dt><dd>" + links + "</dd></div>" : "");

    return '<article class="pj" id="' + esc(idOf(p)) + '">' +
      '<header class="pj-head"><p class="pj-meta"><span>' + num(i) + " / " + num(list.length - 1) + "</span>" +
        '<span class="st">' + esc(p.tag || "") + "</span>" +
        (p.when ? "<span>" + esc(p.when) + "</span>" : "") + "</p>" +
        '<h3 class="pj-title">' + esc(titleOf(p)) + "</h3>" +
        '<p class="pj-lead">' + esc(p.lead || p.blurb || "") + "</p></header>" +
      (p.image
        ? '<figure class="pj-hero"><img src="' + esc(p.image) + '" alt="" decoding="async"></figure>'
        : "") +
      '<div class="pj-grid"><dl class="pj-spec">' + spec + "</dl>" +
        '<ol class="pj-pts">' + (p.points || []).map(function (t) {
          return "<li><p>" + esc(t) + "</p></li>";
        }).join("") + "</ol></div>" +
      (p.note
        ? '<div class="pj-note"><b>' + esc(p.noteLabel || "Limits") + "</b><p style=\"margin:0\">" + esc(p.note) + "</p></div>"
        : "") +
      code(p.code) +
      '<nav class="pj-nav" aria-label="Other projects">' +
        '<a href="#' + esc(idOf(prev)) + '"><span class="l">Previous</span><span class="t">' + esc(titleOf(prev)) + "</span></a>" +
        '<a href="#' + esc(idOf(next)) + '"><span class="l">Next</span><span class="t">' + esc(titleOf(next)) + "</span></a>" +
      "</nav></article>";
  }

  /* ---- the index ----------------------------------------------------- */

  function index() {
    return '<ul class="pj-index">' + list.map(function (p, i) {
      return '<li><a href="#' + esc(idOf(p)) + '"><span class="n">' + num(i) + "</span>" +
        "<div><h3>" + esc(titleOf(p)) + '</h3><span class="s">' + esc(p.blurb || "") + "</span></div>" +
        '<span class="t">' + esc(p.tag || "") + "</span></a></li>";
    }).join("") + "</ul>";
  }

  function show() {
    var want = decodeURIComponent(location.hash.slice(1));
    var at = -1;
    list.forEach(function (p, i) { if (idOf(p) === want) { at = i; } });
    var n = document.getElementById("projects-n");
    var back = document.querySelector(".sec-h .back");
    if (at >= 0) {
      host.innerHTML = one(at);
      if (n) { n.textContent = ""; }
      if (back) { back.textContent = "All projects"; back.setAttribute("href", "projects.html"); }
      document.title = titleOf(list[at]) + " - Kaleb Kim";
      window.setTimeout(function () { window.scrollTo(0, 0); }, 0);
    } else {
      host.innerHTML = index();
      if (n) { n.textContent = list.length + " in all"; }
      if (back) { back.textContent = "Back"; back.setAttribute("href", "index.html"); }
      document.title = "Projects - Kaleb Kim";
    }
  }

  show();
  window.addEventListener("hashchange", show);
}());
