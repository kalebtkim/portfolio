/* The project write-ups, one article each.

   The home page lists these; this page is where they are actually read, so
   it carries the whole body rather than an opening line, and each article
   is addressable by its own id for the list to link into. */
(function () {
  "use strict";

  var S = window.SITE;
  var host = document.getElementById("projects");
  if (!S || !host) { return; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function paras(body) {
    return String(body || "").trim().split(/\n\s*\n/).map(function (p) {
      return "<p>" + esc(p.trim()) + "</p>";
    }).join("");
  }

  /* Short form: points are one line each. */
  function points(list) {
    if (!list || !list.length) { return ""; }
    return '<ul class="pts">' + list.map(function (t) {
      return "<li>" + esc(t) + "</li>";
    }).join("") + "</ul>";
  }

  /* A very small highlighter for the C++ snippets: comments, keywords and
     numbers. Everything else stays plain. Comments are pulled out first so
     a keyword inside one is not coloured. */
  var KW = /\b(void|bool|double|int|auto|const|return|if|for|while|class|struct|enum|private|public|constexpr|inline|using|namespace|template|static|nullptr|true|false|std::optional|Vec3|Quat)\b/g;
  function hl(src) {
    return src.split("\n").map(function (line) {
      var i = line.indexOf("//");
      var x = line.indexOf("<!--");
      if (x >= 0 && (i < 0 || x < i)) { i = x; }
      var code = i < 0 ? line : line.slice(0, i);
      var cm = i < 0 ? "" : line.slice(i);
      code = esc(code)
        .replace(KW, '<span class="k">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?(?:e-?\d+)?)\b/g, '<span class="n">$1</span>');
      return code + (cm ? '<span class="c">' + esc(cm) + "</span>" : "");
    }).join("\n");
  }

  function code(list) {
    return (list || []).map(function (c) {
      return '<figure class="code"><figcaption>' + esc(c.file) + "</figcaption>" +
        "<pre><code>" + hl(String(c.text || "")) + "</code></pre></figure>";
    }).join("");
  }

  function diagram(d) {
    if (!d) { return ""; }
    return '<figure class="diagram"><img src="' + esc(d.src) + '" alt="' + esc(d.alt || "") +
      '" loading="lazy" decoding="async">' +
      (d.caption ? "<figcaption>" + esc(d.caption) + "</figcaption>" : "") + "</figure>";
  }

  var list = S.projects || [];

  function articles(items) {
    return items.map(function (p) {
    var title = p.title || p.name;
    var id = p.id || slug(title);
    var stack = String(p.stack || "").split(",").map(function (t) {
      return t.trim();
    }).filter(Boolean).join("  ·  ");
    /* Buttons come from the project's own links, so a project with no repo
       gets no repo button, and an unlabelled link is named by its host. */
    var btns = (p.links || []).map(function (l) {
      var url = String(l[1] || ""), label = l[0];
      if (!label) {
        label = /(^|\.)github\.com/i.test(url) ? "GitHub"
          : /(^|\.)gitlab\.com/i.test(url) ? "GitLab" : "Visit site";
      }
      return '<a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener">' +
        esc(label) + "</a>";
    }).join("");

    return '<article class="proj" id="' + esc(id) + '">' +
      '<header class="proj-h"><h3>' + esc(title) + "</h3>" +
      (p.tag ? '<span class="tag">' + esc(p.tag) + "</span>" : "") + "</header>" +
      '<div class="proj-body">' +
        (p.image
          ? '<figure><img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async"></figure>'
          : "") +
        '<div class="proj-text">' +
          (p.points ? '<p class="lead">' + esc(p.lead || p.blurb || "") + "</p>" + points(p.points) : paras(p.body)) +
          (p.note ? '<p class="note"><b>' + esc(p.noteLabel || "Limits") + "</b> " + esc(p.note) + "</p>" : "") +
          (stack ? '<dl class="stack"><dt>Stack</dt><dd>' + esc(stack) + "</dd></dl>" : "") +
          (btns ? '<p class="btns">' + btns + "</p>" : "") +
        "</div>" +
      "</div>" + diagram(p.diagram) + code(p.code) + "</article>";
  }).join("");
  }

  function idOf(p) { return p.id || slug(p.title || p.name); }

  /* Arriving with a project's id in the hash shows that project alone;
     with no hash (or one that matches nothing) the whole list shows. */
  function show() {
    var want = decodeURIComponent(location.hash.slice(1));
    var one = list.filter(function (p) { return idOf(p) === want; })[0];
    var n = document.getElementById("projects-n");
    if (one) {
      host.innerHTML = articles([one]) +
        '<p class="all"><a class="btn" href="projects.html">All projects</a></p>';
      if (n) { n.textContent = ""; }
      document.title = (one.title || one.name) + " - Kaleb Kim";
      window.scrollTo(0, 0);
    } else {
      host.innerHTML = articles(list);
      if (n) { n.textContent = list.length + " in all"; }
      document.title = "Projects - Kaleb Kim";
    }
  }

  show();
  window.addEventListener("hashchange", show);
}());
