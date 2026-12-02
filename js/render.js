/* Renders the data in js/content.js into whichever mount points the page has.
   index.html has #decks, #projects and #contact. Nothing here needs editing
   to add content - see content.js. */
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
      var stated = img.getAttribute("data-glow");
      if (stated) {
        var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(stated.trim());
        if (m) {
          var cr = parseInt(m[1], 16), cg = parseInt(m[2], 16), cb = parseInt(m[3], 16);
          var hi = Math.max(cr, cg, cb), lo = Math.min(cr, cg, cb);
          /* lift() keeps only the hue and forces a vivid version of it, which
             is right for a brand colour and wrong for a grey: black has no
             hue to keep and would come back a saturated red. Anything this
             close to neutral is taken as stated, so a black glow reads as a
             dark halo rather than a coloured one. */
          img.style.setProperty("--glow", hi - lo < 34
            ? "rgba(" + cr + "," + cg + "," + cb + ",0.5)"
            : lift(cr, cg, cb));
          return;
        }
      }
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
  /* The three ways to reach him, as one strip rather than three loose
     buttons: a single outline with hairline divisions, so it reads as one
     object on one line under the summary.

     Worded rather than drawn: LinkedIn's and GitHub's marks are their
     trademarks, and an approximation of someone's logo is worse than their
     name set properly. The envelope is a generic shape and no one's
     property, so it is drawn; nothing here is an emoji, which would arrive
     in whatever face and colour the device felt like. */
  function reach() {
    var el = mount("reach");
    if (!el) { return; }

    var links = (S.links || []).map(function (l) {
      return '<a class="seg" href="' + esc(l[2]) + '" target="_blank" rel="noopener">' +
        (l[3]
          ? '<img class="seg-logo" src="' + esc(l[3]) + '" alt="' + esc(l[0]) + '">'
          : '<span class="seg-k">' + esc(l[0]) + "</span>") +
        "<span>" + esc(l[1]) + "</span></a>";
    }).join("");

    var envelope =
      '<svg class="seg-i" viewBox="0 0 16 12" aria-hidden="true" fill="none" ' +
      'stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">' +
      '<rect x="0.75" y="0.75" width="14.5" height="10.5" rx="1.4"/>' +
      '<path d="M1.2 1.6 8 7 14.8 1.6"/></svg>';

    /* a plain pin: a teardrop with a hole, no brand and no emoji */
    var pin =
      '<svg class="seg-i seg-pin" viewBox="0 0 12 15" aria-hidden="true" fill="none" ' +
      'stroke="currentColor" stroke-width="1.25" stroke-linejoin="round">' +
      '<path d="M6 14.2C6 14.2 10.9 9.1 10.9 5.9A4.9 4.9 0 0 0 1.1 5.9C1.1 9.1 6 14.2 6 14.2Z"/>' +
      '<circle cx="6" cy="5.8" r="1.75"/></svg>';

    /* Email first, then the profiles, then the place. */
    el.innerHTML =
      '<a class="seg" href="mailto:' + esc(S.email || "") + '">' + envelope +
      "<span>" + emailMarkup() + "</span></a>" +
      links +
      (S.location
        ? '<span class="seg seg-flat">' + pin + "<span>" + esc(S.location) + "</span></span>"
        : "");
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
      '<div class="card-h"><span>projects/</span></div>' +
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
          /* Buttons come from the project's own links and nowhere else, so a
             project with no repo gets no repo button. Where a link carries
             no label, the host names it: a GitHub button only ever appears
             on a github.com link. */
          var btns = (p.links || []).map(function (l) {
            var url = String(l[1] || ""), label = l[0];
            if (!label) {
              label = /(^|\.)github\.com/i.test(url) ? "GitHub"
                : /(^|\.)gitlab\.com/i.test(url) ? "GitLab"
                : "Visit site";
            }
            return '<a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener">' +
              esc(label) + arrow() + '</a>';
          }).join(" ");
          return '<article class="card" id="' + esc(p.id) + '">' +
            '<div class="card-h"><span>' + esc(p.name) + "</span>" +
            (p.tag ? '<span class="tag">' + esc(p.tag) + "</span>" : "<span></span>") + "</div>" +
            '<div class="proj-body' + (p.image ? "" : " solo") + '">' +
            (p.image ? '<figure><img src="' + esc(p.image) + '" alt="" loading="lazy"></figure>' : "") +
            '<div class="proj-text"><h3>' + esc(p.title || p.name) + "</h3>" + paras(p.body) +
            (p.role ? '<p class="role">' + esc(p.role) + "</p>" : "") +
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
      '<div class="sec-h"><h2>Projects</h2>' +
      '<a class="back" href="index.html">Back</a></div>' +
      '<div class="proj-layout"><div class="index-col">' + index + '</div>' + '<div class="proj-list">' + cards + "</div></div>";

    spy(list);
  }

  /* Below the hero: one project pulled out in full, and what the notes
     amount to. Both are doors to their own page rather than summaries that
     save you the trip. The highlight is simply the first project in the
     list, so reordering content.js reorders this too. */
  function spotlight() {
    var el = mount("spotlight");
    if (!el) { return; }
    var list = S.projects || [], notes = S.notes || [];
    if (!list.length && !notes.length) { return; }

    var p = list[0], feature = "";
    if (p) {
      /* The stack reads as a written list here rather than as a row of
         tagged pills - the chips are still what the projects index uses,
         where there are several to compare at a glance. */
      var stack = String(p.stack || "").split(",").map(function (t) {
        return t.trim();
      }).filter(Boolean).join(", ");
      /* The opening of the write-up rather than a second description kept
         alongside it: edit the project's body and this follows. Cut to
         whole sentences at roughly a panel's worth, since the write-up
         itself has no reason to be panel-sized. */
      var desc = (function (text) {
        var first = String(text || "").trim().split(/\n\s*\n/)[0].trim();
        if (first.length <= 200) { return first; }
        var out = "";
        first.split(/(?<=\.)\s+/).some(function (sentence) {
          if (out && (out + " " + sentence).length > 200) { return true; }
          out = out ? out + " " + sentence : sentence;
          return false;
        });
        return out;
      }(p.body));
      var href = "projects.html#" + esc(p.id || slug(p.title || p.name));
      feature =
        '<article class="spot-card">' +
          '<span class="spot-k">Project highlight</span>' +
          "<h3>" + esc(p.title || p.name) + "</h3>" +
          /* Shot on the left, what it is on the right. The shot alone left
             the panel's whole right half empty, with the background showing
             through where a description belongs. */
          '<div class="spot-row">' +
            (p.image
              ? '<a class="spot-shot" href="' + href + '">' +
                '<img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async">' +
                "</a>"
              : "") +
            '<div class="spot-side">' +
              (desc ? "<p>" + esc(desc) + "</p>" : "") +
              (stack
                ? '<dl class="spot-meta"><dt>Stack</dt><dd>' + esc(stack) + "</dd></dl>"
                : "") +
            "</div>" +
          "</div>" +
          '<div class="spot-foot"><a class="spot-go" href="projects.html">All projects' +
            arrow() + "</a></div>" +
        "</article>";
    }

    /* No outsized numeral at the top. One entry or none, it read as a
       hollow nought taking a third of the panel, and it was also what
       made the panel taller than the experience list it sits opposite.
       Four rows in the same shape as the history's own rows say more in
       less height, and each is counted from the vault rather than
       written down: with nothing in it yet they read as dashes, and they
       fill in on their own as entries arrive. */
    var topics = {};
    notes.forEach(function (n) {
      [].concat(n.tags || n.topic || []).forEach(function (t) {
        if (t) { topics[String(t).trim()] = 1; }
      });
    });
    var nTopics = Object.keys(topics).length;
    var dash = function (v) { return v ? esc(String(v)) : "\u2014"; };
    var row = function (k, v) {
      return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>";
    };

    /* With an empty vault, counting things produces a column of dashes,
       which reads as broken rather than as empty. Until there is
       something to count the panel says what is true instead, and the
       counts appear the moment the first entry does. */
    var rows = notes.length
      ? row("Entries", notes.length) +
        row("Topics", nTopics || "\u2014") +
        row("Sources", dash(notes[0].date))
      : row("Entries", "\u2014") +
        row("Topics", "\u2014") +
        row("Sources", "\u2014");

    var stats =
      '<article class="spot-card spot-notes">' +
        '<span class="spot-k">Notes</span>' +
        '<dl class="stat-rows">' + rows + "</dl>" +
        '<div class="spot-foot"><a class="spot-go" href="notes.html">Open notes' +
          arrow() + "</a></div>" +
      "</article>";

    /* Notes first, project after it, on the same two widths as the hero
       above. The sides are swapped from how this started: notes sit under
       the prose and the project under the history. */
    el.innerHTML = '<div class="spot">' + stats + feature + "</div>";
  }



  /* Education and experience, stacked where the profile panel used to be.
     One row each: the mark, who, what, and the years. */
  function history() {
    var el = mount("history");
    if (!el) { return; }
    var edu = S.education || [], exp = S.experience || [];
    if (!edu.length && !exp.length) { return; }

    function rows(list, name, sub) {
      return list.map(function (e, i) {
        /* A second stint at the same place repeats nothing: the mark is
           held back and a spur runs down from the one above it instead,
           so the two rows read as one run rather than as a duplicate. */
        var same = i > 0 && list[i - 1][name] === e[name];
        return '<li' + (same ? ' class="same"' : "") + ">" +
          (e.mark
            ? '<img class="mark" src="' + esc(e.mark) + '" alt="' + esc(same ? "" : e[name]) + '"' +
              (e.glow ? ' data-glow="' + esc(e.glow) + '"' : "") + ' loading="lazy">'
            : '<span class="mark"></span>') +
          '<span class="who"><span class="org">' + esc(e[name]) + "</span>" +
          (e[sub] ? '<span class="sub">' + esc(e[sub]) + "</span>" : "") + "</span>" +
          (e.when ? '<span class="when">' + esc(e.when) + "</span>" : "") +
          "</li>";
      }).join("");
    }

    function block(title, html, shown) {
      return '<section class="hist-col" data-shown="' + shown + '">' +
        '<h2 class="hist-h">' + title + "</h2>" +
        '<ol class="hist-list">' + html + "</ol>" +
        '<button class="more" type="button" hidden></button></section>';
    }

    el.innerHTML =
      block("Education", rows(edu, "school", "line"), 1) +
      block("Experience", rows(exp, "org", "role"), 1);
    glows();
    fitHistory(el);
  }

  /* Each list is cut to its own count, stated on the block. The contact
     strip is pushed to the foot of the column beside this one with an auto
     margin, so the two columns end level without either measuring the
     other, which is why nothing here needs to know the window size. */
  function fitHistory(wrap) {
    var cols = [].slice.call(wrap.querySelectorAll(".hist-col"));
    if (!cols.length) { return; }

    var state = cols.map(function (col) {
      return {
        list: col.querySelector(".hist-list"),
        items: [].slice.call(col.querySelectorAll(".hist-list > li")),
        btn: col.querySelector(".more"),
        shown: parseInt(col.getAttribute("data-shown"), 10) || 2
      };
    });
    /* open is per list: one flag for both meant a click on either toggle
       expanded the pair.

       The cut holds at every width. It used to be lifted once the columns
       fell into one, on the reasoning that there was nothing left to line
       up with, but that is backwards: a phone is where a long list costs
       the most to scroll past, so arriving with both lists already open is
       worse there than anywhere. */
    function apply() {
      state.forEach(function (c) {
        var n = c.open ? c.items.length : c.shown;
        c.items.forEach(function (li, i) { li.hidden = i >= n; });
        var rest = c.items.length - n;
        c.btn.hidden = rest <= 0 && !c.open;
        c.btn.textContent = c.open ? "see less" : "see " + rest + " more";
      });
    }

    /* The toggle used to land in one frame, which reads as the list being
       replaced rather than opened.

       Animating the list's height was the obvious way to soften that and
       the wrong one: height is a layout property, so every frame relaid
       out and repainted this block, over a background whose tiles carry a
       CSS filter. The work is small per frame and still enough to stutter.

       So the layout change happens once, up front, and what moves after
       that moves on the compositor. Measured either side of the change,
       exactly four things shift: the two columns and the two buttons
       inside them. Each is offset back to where it was and released, which
       looks like the list growing and costs no layout at all. The buttons
       are inside the columns they follow, so their own offset has the
       column's taken out of it or the two transforms would compound. */
    /* Everything that can be moved by a row appearing. The columns and
       their buttons always shift, against each other; where the hero has
       no slack left to absorb the change - narrow screens, where the two
       columns stack - the whole lower band goes down with them, and it is
       named here rather than each card inside it, since they all travel
       together and one transform carries the lot. Which of these actually
       moved is measured, not assumed: on a wide screen the lower band
       does not, and gets no animation. */
    var MOVERS = ".hist-col, .hist-col .more, .lower";

    var slow = !!(window.reducedMotion && window.reducedMotion());
    var can = !slow && typeof document.createElement("div").animate === "function";
    var EASE = "cubic-bezier(.33, .9, .36, 1)";

    function toggle(c) {
      if (!can) { c.open = !c.open; apply(); return; }

      var movers = [].slice.call(document.querySelectorAll(MOVERS));
      var top = function (el) { return el.getBoundingClientRect().top; };
      var before = movers.map(top);
      var was = c.items.filter(function (li) { return !li.hidden; });

      c.open = !c.open;
      apply();                                  /* the one layout pass */

      /* Document order puts an ancestor before its descendants, so the
         nearest enclosing mover is the last one before this that contains
         it, and its own offset comes out of this one's - otherwise the two
         transforms would compound and the inner element would travel
         twice as far. Anything with no mover around it keeps its raw
         offset. */
      var shift = [];
      movers.forEach(function (el, i) {
        var d = before[i] - top(el);
        for (var j = i - 1; j >= 0; j--) {
          if (movers[j].contains(el)) { d -= shift[j]; break; }
        }
        shift.push(d);
      });

      /* Clicked again mid-slide, the offset is measured from where the
         element visibly is, since a rect carries the transform with it -
         so it picks up from there rather than snapping back. The run still
         in flight is dropped, or two animations would drive the same
         property at once. */
      var slide = function (el, d) {
        if (!el) { return; }
        el.getAnimations().forEach(function (a) { a.cancel(); });
        if (Math.abs(d) < 0.5) { return; }
        el.animate(
          [{ transform: "translateY(" + d + "px)" }, { transform: "none" }],
          { duration: 170, easing: EASE }
        );
      };
      movers.forEach(function (el, i) { slide(el, shift[i]); });

      /* Only the rows that were not already there move: on the way back in
         the ones staying put would otherwise flicker. */
      if (c.open) {
        c.items.filter(function (li) {
          return !li.hidden && was.indexOf(li) === -1;
        }).forEach(function (li) {
          /* Opacity only, all together. The column they sit in is already
             sliding, and a translate of their own on top of it read as two
             motions; a stagger on top of that stretched one toggle to
             nearly half a second, which is where "laggy" comes from even
             when no frame is late. */
          li.animate([{ opacity: 0 }, { opacity: 1 }],
            { duration: 150, easing: EASE, fill: "backwards" });
        });
      }
    }

    state.forEach(function (c) {
      c.open = false;
      c.btn.addEventListener("click", function () { toggle(c); });
    });

    apply();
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
      '<div class="sec-h"><h2>Notes</h2>' +
      '<a class="back" href="index.html">Back</a></div>' +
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
  /* Each item carries a mark as well as its words. On a wide bar both
     show; on a phone the words are dropped and the marks stand in, which
     is the whole bar on one line instead of four stacked blocks. The mark
     is never the only thing a screen reader gets: the label stays in the
     markup and is hidden visually, not removed. */
  function contact() {
    var el = mount("contact");
    if (!el) { return; }

    var ico = function (inner, box) {
      return '<svg class="btn-i" viewBox="0 0 ' + (box || "16 12") + '" ' +
        'aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ' +
        'stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' +
        inner + "</svg>";
    };
    var envelope = ico('<rect x="0.75" y="0.75" width="14.5" height="10.5" rx="1.4"/>' +
      '<path d="M1.2 1.6 8 7 14.8 1.6"/>');
    var upward = ico('<path d="M7 11.4V2.6"/><path d="M3.1 6.3 7 2.4l3.9 3.9"/>', "14 14");

    var links = (S.links || []).map(function (l) {
      var mark = l[3]
        ? '<img class="btn-i btn-logo" src="' + esc(l[3]) + '" alt="" aria-hidden="true">'
        : "";
      return '<a class="btn" href="' + esc(l[2]) + '" target="_blank" rel="noopener">' +
        mark + '<span class="t"><span class="k">' + esc(l[0]) + "</span>" +
        '<span class="v">: ' + esc(l[1]) + "</span></span>" +
        '<span class="sr">' + esc(l[0]) + "</span></a>";
    }).join("");

    el.innerHTML = '<div class="in"><span class="lab">Contact</span><div class="items">' +
      '<a class="btn" href="mailto:' + esc(S.email || "") + '">' + envelope +
      '<span class="t"><span class="k">Email</span><span class="v">: ' +
      emailMarkup() + "</span></span><span class=\"sr\">Email</span></a>" +
      links +
      '<a class="btn btn-top" href="#top">' + upward +
      '<span class="t"><span class="v">Back to </span><span class="k">top</span></span>' +
      '<span class="sr">Back to top</span></a></div></div>';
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

  reach();
  history();
  spotlight();
  projects();
  notes();
  contact();
  copyButtons();
  navspy();
})();
