/* Renders the data in js/content.js into whichever mount points the page has.
   index.html has #decks, #projects and #contact. Nothing here needs editing
   to add content — see content.js. */
(function () {
  var S = window.SITE || {};
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var paras = function (b) {
    return blocks(b).map(function (p) {
      if (p && p.img) {
        return '<figure class="post-fig' + (p.light ? " light" : "") + '">' +
          '<img src="' + esc(p.img) + '" alt="' + esc(p.caption || "") + '" loading="lazy">' +
          (p.caption ? "<figcaption>" + esc(p.caption) + "</figcaption>" : "") + "</figure>";
      }
      return "<p>" + esc(p) + "</p>";
    }).join("");
  };
  /* --- authoring helpers --------------------------------------------------
     A body may be one string with blank lines between paragraphs, or a list.
     A line of the form ![caption](img/file.png) becomes a figure; add
     {light} after it to sit the picture on a white card. */
  var slug = function (t) {
    return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  };
  var blocks = function (body) {
    if (Array.isArray(body)) { return body; }
    return String(body || "").trim().split(/\n\s*\n/).map(function (chunk) {
      var line = chunk.trim();
      var m = line.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*(\{light\})?$/);
      if (m) { return { img: m[2], caption: m[1], light: !!m[3] }; }
      return line.replace(/\s*\n\s*/g, " ");
    }).filter(Boolean);
  };
  var plain = function (body) {
    return blocks(body).filter(function (b) { return typeof b === "string"; });
  };
  /* fields you can leave out, worked out from what you did write */
  var fill = function (item, i) {
    var o = {}, k;
    for (k in item) { if (Object.prototype.hasOwnProperty.call(item, k)) { o[k] = item[k]; } }
    var text = plain(o.body);
    o.id = o.id || slug(o.title || o.name) || "item-" + (i + 1);
    var cut = function (str, n) {
      if (str.length <= n) { return str; }
      var t = str.slice(0, n);
      return t.slice(0, Math.max(t.lastIndexOf(" "), n - 20)).replace(/[,;:.\s]+$/, "") + "\u2026";
    };
    o.excerpt = o.excerpt || cut(text[0] || "", 190);
    /* the home panel shows a longer run of the real writing, clearly trimmed */
    o.teaser = cut(text.join(" "), 330);
    o.blurb = o.blurb || cut((text[0] || "").split(/(?<=\.)\s/)[0], 54);
    if (!o.read) {
      var words = text.join(" ").split(/\s+/).length;
      o.read = Math.max(1, Math.round(words / 200)) + " min read";
    }
    return o;
  };
  var prepped = function (list) { return (list || []).map(fill); };

  /* U+2197 has an emoji presentation, and iOS picks it: the arrow came
     out as a blue sticker instead of a letterform. Drawn here so it
     takes currentColor and the surrounding weight, and cannot be
     substituted by the system at all. */
  var arrow = function () {
    return '<svg class="ico" viewBox="0 0 10 10" aria-hidden="true" focusable="false">' +
           '<path d="M3 7L7 3M4.2 3H7v2.8"/></svg>';
  };
  var mount = function (id) { return document.getElementById(id); };

  function emailMarkup() { return esc(S.email || ""); }

  /* Reads a logo's own dominant colour off a canvas, so the glow behind
     each mark matches the file without anyone writing the colour down.
     Pixels are weighted by saturation, so a maroon square with white
     lettering reports maroon rather than pink. */
  function dominant(img) {
    var size = 24;
    var c = document.createElement("canvas");
    c.width = c.height = size;
    c.getContext("2d").drawImage(img, 0, 0, size, size);

    var px = c.getContext("2d").getImageData(0, 0, size, size).data;
    var r = 0, g = 0, b = 0, total = 0;

    for (var i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 24) { continue; }
      var hi = Math.max(px[i], px[i + 1], px[i + 2]);
      var lo = Math.min(px[i], px[i + 1], px[i + 2]);
      var weight = (hi - lo) / 255 + 0.06;      /* saturation, plus a floor */
      r += px[i] * weight; g += px[i + 1] * weight; b += px[i + 2] * weight;
      total += weight;
    }
    if (!total) { return null; }
    return lift(r / total, g / total, b / total);
  }

  /* A logo's own colour is usually too dark to glow against a dark page.
     This keeps the hue and pushes it to a fixed brightness and saturation,
     so maroon stays maroon but actually emits light. */
  function lift(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var hi = Math.max(r, g, b), lo = Math.min(r, g, b), h = 0, d = hi - lo;

    if (d) {
      if (hi === r)      { h = ((g - b) / d + (g < b ? 6 : 0)) / 6; }
      else if (hi === g) { h = ((b - r) / d + 2) / 6; }
      else               { h = ((r - g) / d + 4) / 6; }
    }

    var sat = 0.70, light = 0.50;
    var q = light + sat - light * sat;
    var pp = 2 * light - q;

    var channel = function (t) {
      if (t < 0) { t += 1; }
      if (t > 1) { t -= 1; }
      if (t < 1 / 6) { return pp + (q - pp) * 6 * t; }
      if (t < 1 / 2) { return q; }
      if (t < 2 / 3) { return pp + (q - pp) * (2 / 3 - t) * 6; }
      return pp;
    };

    /* carried as rgba: the glow should read as a hint of the colour, not
       a lamp behind a 32px badge */
    return "rgba(" + Math.round(channel(h + 1 / 3) * 255) + "," +
           Math.round(channel(h) * 255) + "," +
           Math.round(channel(h - 1 / 3) * 255) + ",0.34)";
  }

  function glows() {
    var marks = document.querySelectorAll("img.mark");
    Array.prototype.forEach.call(marks, function (img) {
      var paint = function () {
        try {
          var c = dominant(img);
          if (c) { img.style.setProperty("--glow", c); }
        } catch (e) { /* a tainted canvas just means no glow */ }
      };
      if (img.complete && img.naturalWidth) { paint(); }
      else { img.addEventListener("load", paint); }
    });
  }

  /* --- profile + latest post ------------------------------------------- */
  function decks() {
    var el = mount("decks");
    if (!el) { return; }

    var rows = (S.profile || []).map(function (r) {
      var mark = r[3]
        ? '<img class="mark" src="' + esc(r[3]) + '" alt="' + esc(r[4] || "") + '">'
        : "<span></span>";
      return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) +
        (r[2] ? '<span class="sep">|</span><span class="sub">' + esc(r[2]) + "</span>" : "") +
        "</dd>" + mark + "</div>";
    }).join("");

    var linkRows = (S.links || []).map(function (l) {
      return "<div><dt>" + esc(l[0]) + "</dt><dd>" + esc(l[1]) + "</dd>" +
        '<a class="btn" href="' + esc(l[2]) + '" target="_blank" rel="noopener">Open' + arrow() + '</a></div>';
    }).join("");

    var emailRow = "<div><dt>Email</dt><dd class=\"addr\">" + emailMarkup() + "</dd>" +
      '<button class="btn" data-copy-email type="button">Copy</button></div>';

    el.innerHTML =
      '<section class="card"><dl>' + rows + linkRows + emailRow + "</dl></section>";

    glows();
  }

  /* --- projects: index bar and cards ------------------------------------ */
  function projects() {
    var el = mount("projects");
    if (!el) { return; }
    var list = prepped(S.projects);

    /* A file tree. The branch lines are drawn in CSS rather than typed as
       box-drawing characters: those only join up in a font that has them
       cut to meet, and in the usual fallbacks they arrive with visible
       gaps at every corner. Borders meet exactly, at any size. */
    var slug = function (t) {
      return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    };
    var index = '<nav class="card index tree" aria-label="Project index">' +
      '<div class="card-h"><span>projects/</span><span class="tag">' + list.length + "</span></div>" +
      (list.length
        ? "<ol>" + list.map(function (p) {
            return '<li><a href="#' + esc(p.id) + '">' +
              '<span class="n">' + esc(slug(p.name)) + "</span>" +
              (p.blurb ? '<span class="d">' + esc(p.blurb) + "</span>" : "") +
              "</a></li>";
          }).join("") + "</ol>"
        : '<p class="empty-note">Nothing listed yet.</p>') + "</nav>";

    var cards = list.length
      ? list.map(function (p) {
          var btns = (p.links || []).map(function (l) {
            return '<a class="btn" href="' + esc(l[1]) + '" target="_blank" rel="noopener">' +
              esc(l[0]) + arrow() + '</a>';
          }).join(" ");
          return '<article class="card" id="' + esc(p.id) + '">' +
            '<div class="card-h"><span>' + esc(p.name) + "</span>" +
            (p.tag ? '<span class="tag">' + esc(p.tag) + "</span>" : "<span></span>") + "</div>" +
            '<div class="proj-body' + (p.image ? "" : " solo") + '">' +
            (p.image ? '<figure><img src="' + esc(p.image) + '" alt="" loading="lazy"></figure>' : "") +
            '<div class="proj-text"><h3>' + esc(p.title || p.name) + "</h3>" + paras(p.body) +
            (p.result ? '<p class="res"><b>Result</b>' + esc(p.result) + "</p>" : "") +
            (p.stack ? '<dl class="stack"><dt>Stack</dt><dd>' + esc(p.stack) + "</dd></dl>" : "") +
            (btns ? '<p class="btns">' + btns + "</p>" : "") +
            "</div></div></article>";
        }).join("")
      : '<section class="card"><div class="card-h"><span>Projects</span></div>' +
        '<div class="post"><h3>Nothing here yet</h3>' +
        '<p class="empty">Add a project to the <code>projects</code> list in ' +
        "js/content.js and it shows up here and in the index.</p></div></section>";

    el.innerHTML =
      '<div class="sec-h"><h2>Projects</h2><span class="count">' + list.length +
      (list.length === 1 ? " entry" : " entries") + "</span></div>" +
      '<div class="proj-layout"><div class="index-col">' + index + '</div>' + '<div class="proj-list">' + cards + "</div></div>";

    spy(list);
  }

  /* Every page but the home page carries a path line: where you are,
     written the way the project index writes a directory, and the sibling
     pages beside it. It reuses the file tree's idiom rather than inventing
     a second navigation language for the two inner pages, and it says what
     a bare pair of buttons could not: which page this is. */
  var PAGES = [
    ["index.html", "home"],
    ["projects.html", "projects"],
    ["notes.html", "notes"]
  ];
  function pathbar() {
    var el = mount("pathbar");
    if (!el) { return; }
    var here = location.pathname.split("/").pop() || "index.html";
    var self = PAGES.filter(function (p) { return p[0] === here; })[0];
    if (!self) { return; }

    var siblings = PAGES.filter(function (p) { return p[0] !== here; })
      .map(function (p) {
        return '<a href="' + p[0] + '">' + esc(p[1]) + "</a>";
      }).join('<span class="dot">\u00b7</span>');

    el.innerHTML =
      '<a class="root" href="index.html">' + esc(S.site || "kalebkim.dev") + "</a>" +
      '<span class="sep">/</span><span class="here">' + esc(self[1]) + "</span>" +
      '<span class="gap"></span><span class="jump">' + siblings + "</span>";
    el.setAttribute("aria-label", "Site");
  }

  /* Education and experience, side by side. */
  function history() {
    var el = mount("history");
    if (!el) { return; }
    var edu = S.education || [], exp = S.experience || [];
    if (!edu.length && !exp.length) { return; }

    function when(a, b) {
      if (!a && !b) { return ""; }
      return '<span class="when">' + esc(a && b ? a + " \u2013 " + b : a || b) + "</span>";
    }
    function mark(src, alt) {
      return src
        ? '<img class="mark" src="' + esc(src) + '" alt="' + esc(alt || "") + '" loading="lazy">'
        : '<span class="mark"></span>';
    }
    function row(m, alt, title, sub, a, b) {
      return "<li>" + mark(m, alt) +
        '<div class="who"><span class="org">' + esc(title) + "</span>" +
        (sub ? '<span class="sub">' + esc(sub) + "</span>" : "") + "</div>" +
        when(a, b) + "</li>";
    }

    var eduRows = edu.map(function (e) {
      return row(e.mark, e.school, e.school, e.line, e.from, e.to);
    }).join("");
    var expRows = exp.map(function (e) {
      return row(e.mark, e.org, e.org,
        [e.role, e.note].filter(Boolean).join(" \u00b7 "), e.from, e.to);
    }).join("");

    el.innerHTML =
      '<div class="hist">' +
        '<section class="card hist-col" data-col="edu">' +
          '<div class="card-h"><span>Education</span><span class="tag">' + edu.length + "</span></div>" +
          '<ol class="hist-list">' + eduRows + "</ol>" +
        "</section>" +
        '<section class="card hist-col" data-col="exp">' +
          '<div class="card-h"><span>Experience</span><span class="tag">' + exp.length + "</span></div>" +
          '<ol class="hist-list">' + expRows + "</ol>" +
          '<button class="btn more" type="button" hidden></button>' +
        "</section>" +
      "</div>";

    clampExperience(el);
    glows();
  }

  /* The experience column is cut to the height of the education column
     beside it, and whatever did not fit folds behind a button. Measured
     rather than counted: the two columns hold different numbers of rows of
     different heights, and the rows reflow at every width, so any fixed
     count would be wrong at some size. Recomputed on resize for the same
     reason, and skipped entirely once the two columns have stacked, where
     there is no height to match and cutting the list would only hide
     things for no reason. */
  function clampExperience(root) {
    var eduCol = root.querySelector('[data-col="edu"]');
    var expCol = root.querySelector('[data-col="exp"]');
    if (!eduCol || !expCol) { return; }
    var list = expCol.querySelector(".hist-list");
    var btn = expCol.querySelector(".more");
    var items = [].slice.call(list.children);
    var open = false;

    function apply() {
      list.style.maxHeight = "";
      expCol.classList.remove("is-clamped");
      if (open) { btn.hidden = items.length === 0; btn.textContent = "Show less"; return; }

      var stacked = Math.abs(eduCol.getBoundingClientRect().top -
                             expCol.getBoundingClientRect().top) > 4;
      if (stacked) { btn.hidden = true; return; }

      /* The education column's own content height, not its box: the two
         are stretched to match each other, so reading the box back would
         be reading this function's own output. */
      var eduList = eduCol.querySelector(".hist-list");
      var target = eduCol.querySelector(".card-h").getBoundingClientRect().height +
                   eduList.scrollHeight;
      var head = expCol.querySelector(".card-h").getBoundingClientRect().height;
      var top = list.getBoundingClientRect().top;
      var full = target - head;
      var count = function (room) {
        return items.filter(function (li) {
          return li.getBoundingClientRect().bottom - top <= room + 1;
        }).length;
      };

      if (count(full) >= items.length) { btn.hidden = true; return; }

      /* The button is part of this column's height, so the rows have to
         give up the space it will occupy. Measured with it shown, since
         a hidden element has no height to read. */
      btn.hidden = false;
      btn.textContent = "Show more";
      /* margin-top is auto here, which computes to the string "auto" and
         would make this NaN and the whole measurement meaningless */
      var bs = window.getComputedStyle(btn);
      var num = function (v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; };
      var btnH = btn.getBoundingClientRect().height +
                 num(bs.marginTop) + num(bs.marginBottom);
      /* Cut to the space available rather than to the last row that fits
         whole. Stopping on a row boundary left as much as a row's worth of
         dead space above the button, and a part-row under the fade reads
         as a list that carries on, which is what it is. */
      var room = Math.max(60, full - btnH);
      var fits = Math.max(1, count(room - 6));
      list.style.maxHeight = room + "px";
      expCol.classList.add("is-clamped");
      btn.textContent = "Show " + (items.length - fits) + " more";
    }

    btn.addEventListener("click", function () { open = !open; apply(); });

    apply();
    var queued = false;
    window.addEventListener("resize", function () {
      if (queued) { return; }
      queued = true;
      window.requestAnimationFrame(function () { queued = false; apply(); });
    }, { passive: true });
  }

  /* Notes: short written entries, newest first. Same card shell as a
     project so the two pages read as one site. */
  function notes() {
    var el = mount("notes");
    if (!el) { return; }
    var list = (S.notes || []).slice();

    var cards = list.length
      ? list.map(function (n, i) {
          return '<article class="card" id="note-' + (i + 1) + '">' +
            '<div class="card-h"><span>' + esc(n.title || "Untitled") + "</span>" +
            (n.date ? '<span class="tag">' + esc(n.date) + "</span>" : "<span></span>") + "</div>" +
            '<div class="proj-body solo"><div class="proj-text">' +
            paras(n.body) + "</div></div></article>";
        }).join("")
      : '<section class="card"><div class="card-h"><span>Notes</span></div>' +
        '<div class="post"><h3>Nothing here yet</h3>' +
        '<p class="empty">Add an entry to the <code>notes</code> list in ' +
        "js/content.js and it shows up here.</p></div></section>";

    el.innerHTML =
      '<div class="sec-h"><h2>Notes</h2><span class="count">' + list.length +
      (list.length === 1 ? " entry" : " entries") + "</span></div>" +
      '<div class="proj-list">' + cards + "</div>";
  }

  /* Mark the nav link for wherever you are. A link to another file is
     current only when that file IS this page; an in-page anchor becomes
     current while its section is in view, the same way the project index
     works. Runs on both pages from the one function. */
  function navspy() {
    var links = [].slice.call(document.querySelectorAll(".nav a"));
    if (!links.length) { return; }

    var here = location.pathname.split("/").pop() || "index.html";
    var hashed = [];

    links.forEach(function (a) {
      var href = a.getAttribute("href") || "";
      var cut = href.indexOf("#");
      var file = (cut === -1 ? href : href.slice(0, cut)).split("/").pop();
      var id = cut === -1 ? "" : href.slice(cut + 1);

      if (file && file !== here) { return; }       /* another page entirely */
      if (!id) { a.setAttribute("aria-current", "page"); return; }
      var sec = document.getElementById(id);
      if (sec) { hashed.push({ a: a, sec: sec, id: id }); }
    });

    if (!hashed.length || !window.IntersectionObserver) { return; }

    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var on = hashed.filter(function (h) { return seen[h.id]; })[0];
      hashed.forEach(function (h) {
        if (on && h === on) { h.a.setAttribute("aria-current", "true"); }
        else { h.a.removeAttribute("aria-current"); }
      });
    }, { rootMargin: "-64px 0px -55% 0px" });

    hashed.forEach(function (h) { io.observe(h.sec); });
  }

  /* Highlight the index entry for whichever card you are reading.

     This used to ask an IntersectionObserver for the first card touching
     a band near the top of the screen, which got the last entries wrong:
     a tall card only has to clip the band by a pixel to keep winning
     over the card actually filling the screen, and a card near the foot
     of the page may never reach the band at all before scrolling stops.

     So it measures instead: the current card is whichever one covers
     the most of the screen. */
  function spy(list) {
    var links = {};
    [].forEach.call(document.querySelectorAll(".index a"), function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });
    var nodes = list.map(function (p) {
      return { id: p.id, el: document.getElementById(p.id) };
    }).filter(function (n) { return n.el; });
    if (!nodes.length) { return; }

    var TOP = 24;   /* just breathing room; there is no fixed bar now */

    /* Whichever card covers the most screen is the one being read. Not
       "the first card past a line": the last cards never cross one,
       because the page stops scrolling while they are still low on the
       screen, which is why they could never be selected. Area has no
       such dead zone, and needs no special case at the foot of the
       page. */
    function pick() {
      var vh = window.innerHeight, best = null, bestSeen = -1;

      nodes.forEach(function (n) {
        var r = n.el.getBoundingClientRect();
        var seen = Math.min(r.bottom, vh) - Math.max(r.top, TOP);
        if (seen > bestSeen) { bestSeen = seen; best = n; }
      });

      var id = best ? best.id : nodes[0].id;

      /* Area alone still cannot reach the final entry when the last card
         is shorter than the one above it: at the foot of the page both
         are fully on screen and the taller one always wins. Once there
         is nothing left to scroll, you are looking at the last card. */
      if (window.innerHeight + window.pageYOffset >=
          document.documentElement.scrollHeight - 2) {
        id = nodes[nodes.length - 1].id;
      }

      Object.keys(links).forEach(function (k) {
        if (k === id) { links[k].setAttribute("aria-current", "true"); }
        else { links[k].removeAttribute("aria-current"); }
      });
    }

    var queued = false;
    function onScroll() {
      if (queued) { return; }
      queued = true;
      window.requestAnimationFrame(function () { queued = false; pick(); });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    pick();
  }

  /* --- contact bar ------------------------------------------------------ */
  function contact() {
    var el = mount("contact");
    if (!el) { return; }
    var links = (S.links || []).map(function (l) {
      return '<a class="btn" href="' + esc(l[2]) + '" target="_blank" rel="noopener">' +
        '<span class="k">' + esc(l[0]) + '</span>' +
        '<span class="v">: ' + esc(l[1]) + arrow() + "</span></a>";
    }).join("");
    el.innerHTML = '<div class="in"><span class="lab">Contact</span><div class="items">' +
      '<button class="btn" data-copy-email type="button">' +
      '<span class="k">Email</span><span class="v">: ' + emailMarkup() + "</span></button>" +
      links + '<a class="btn" href="#top"><span class="v">Back to </span>' +
      '<span class="k">top</span></a></div></div>';
  }

  /* --- copy buttons ----------------------------------------------------- */
  function copyButtons() {
    var addrText = S.email || "";
    [].forEach.call(document.querySelectorAll("[data-copy-email]"), function (b) {
      var original = b.innerHTML;
      b.addEventListener("click", function () {
        var addr = addrText;
        var legacy = function () {
          var t = document.createElement("textarea");
          t.value = addr;
          t.setAttribute("readonly", "");
          t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
          document.body.appendChild(t);
          t.select();
          var ok = false;
          try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
          document.body.removeChild(t);
          return ok;
        };
        var done = function (ok) {
          b.textContent = ok ? "Copied" : "Copy failed";
          setTimeout(function () { b.innerHTML = original; }, 1600);
        };
        if (navigator.clipboard) {
          navigator.clipboard.writeText(addr).then(function () { done(true); },
                                                   function () { done(legacy()); });
        } else { done(legacy()); }
      });
    });
  }

  pathbar();
  decks();
  history();
  projects();
  notes();
  contact();
  copyButtons();
  navspy();
})();
