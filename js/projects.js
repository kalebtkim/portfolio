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

  var list = S.projects || [];

  host.innerHTML = list.map(function (p) {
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
        '<div class="proj-text">' + paras(p.body) +
          (p.role ? '<p class="role">' + esc(p.role) + "</p>" : "") +
          (stack ? '<dl class="stack"><dt>Stack</dt><dd>' + esc(stack) + "</dd></dl>" : "") +
          (btns ? '<p class="btns">' + btns + "</p>" : "") +
        "</div>" +
      "</div></article>";
  }).join("");

  var n = document.getElementById("projects-n");
  if (n) { n.textContent = list.length + " in all"; }

  /* Arriving from the home page's list with a hash: the bar is fixed, so
     let CSS scroll-padding place it rather than the browser's own idea of
     the top of the element. */
  if (location.hash) {
    var el = document.getElementById(location.hash.slice(1));
    if (el) { window.setTimeout(function () { el.scrollIntoView({ block: "start" }); }, 0); }
  }
}());
