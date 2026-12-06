#!/usr/bin/env python3
"""Layout tests for kalebkim.dev.

Loads every page at a spread of viewport sizes, in both orientations, and
checks the things that actually break when a layout is tuned by hand: content
running off the side, text clipped by its own box, rows landing on top of each
other, and the contact bar being unreachable or cut off.

The contact bar gets the most attention because it is the one element that has
to survive every width: it carries the only way to reach me from a phone.

Usage:
    python3 tools/layout-test.py              # serves the folder itself
    python3 tools/layout-test.py --url ...    # test a deployed copy
    python3 tools/layout-test.py --keep-going # report everything, don't stop

Exit code is 0 when every check passes, 1 otherwise, so it can gate a deploy.
"""

import argparse
import http.server
import os
import socketserver
import subprocess
import sys
import threading

PAGES = ["index.html", "projects.html"]

# width, height, label. Each is also run rotated, so this covers both
# orientations without naming them twice.
SIZES = [
    (320, 568, "small phone"),
    (360, 780, "phone"),
    (390, 844, "phone"),
    (430, 932, "large phone"),
    (768, 1024, "tablet"),
    (834, 1112, "tablet"),
    (1024, 1366, "large tablet"),
    (1280, 800, "laptop"),
    (1440, 900, "laptop"),
    (1920, 1080, "desktop"),
    (2560, 1080, "ultrawide"),
]

# Runs in the page. Returns a dict of measurements; the assertions live in
# Python so failures can explain themselves.
PROBE = r"""
async () => {
  const vw = innerWidth, vh = innerHeight;
  const r = e => e.getBoundingClientRect();
  const out = { vw, vh };

  const de = document.documentElement;
  out.hscroll = Math.round(de.scrollWidth - de.clientWidth);

  // anything in normal flow poking out the side. Absolutely positioned
  // layers are the art and its scrim, which are meant to bleed.
  const spill = [];
  document.querySelectorAll('body *').forEach(e => {
    const b = r(e);
    if (!b.width || !b.height) return;
    const cs = getComputedStyle(e);
    if (cs.position === 'absolute' || cs.position === 'fixed') return;
    if (b.right > vw + 1.5 || b.left < -1.5) {
      spill.push((e.className || e.tagName).toString().trim().slice(0, 28));
    }
  });
  out.spill = [...new Set(spill)].slice(0, 5);

  // text clipped by its own box
  const clipped = [];
  document.querySelectorAll('h1, h2, h3, dt, dd, .n, .lab, .btn').forEach(e => {
    const cs = getComputedStyle(e);
    if (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden') return;
    if (e.scrollWidth > e.clientWidth + 1 && cs.whiteSpace === 'nowrap') {
      clipped.push((e.className || e.tagName).toString().trim().slice(0, 28));
    }
  });
  out.clipped = [...new Set(clipped)].slice(0, 5);

  // profile rows: a label must never sit on top of its value
  out.rowOverlap = [...document.querySelectorAll('.card dl > div')].some(row => {
    const dt = row.querySelector('dt'), dd = row.querySelector('dd');
    if (!dt || !dd) return false;
    const a = r(dt), b = r(dd);
    return a.right > b.left + 1 && a.left < b.right - 1 &&
           a.bottom > b.top + 1 && a.top < b.bottom - 1;
  });

  // ---- however this page offers contact ----
  // an institution's name sets on one line at every size, and is never
  // cut off by its own column doing it. The lists start with one row
  // showing, so everything behind the button is revealed first - a row
  // that is display:none measures as no lines at all and would pass a
  // check it was never asked.
  [...document.querySelectorAll('.more')].forEach(b => b.click());
  out.orgs = [...document.querySelectorAll('.rows li:not([hidden]) .who')].map(o => ({
    text: o.textContent,
    lines: Math.round(r(o).height / parseFloat(getComputedStyle(o).lineHeight)),
    overflow: Math.round(o.scrollWidth - o.clientWidth),
  }));

  // the page scrolls but shows no rail for it: the two widths agree only
  // when nothing has been taken out of the viewport for a scrollbar
  out.railFree = document.documentElement.clientWidth === window.innerWidth;

  // the block that uncovers the name has to leave. Nothing may be painted
  // over the name once its animation is done.
  const cover = document.querySelector('.name-cover');
  if (cover) {
    const c = r(cover), n = r(document.querySelector('.name-in'));
    out.coverGone = c.right <= n.left + 1 || c.left >= n.right - 1 ||
                    getComputedStyle(cover).display === 'none' ||
                    c.width < 1;
  }

  // the way back to the top: present once the page has been scrolled, big
  // enough to press, and inside the viewport
  window.scrollTo({ top: Math.max(400, document.documentElement.scrollHeight / 2), behavior: 'instant' });
  // the observer that reveals it runs on the next frame, not on the scroll
  await new Promise(res => setTimeout(res, 120));
  const top = document.querySelector('.totop');
  if (top) {
    const t = r(top);
    out.totop = {
      w: Math.round(t.width), h: Math.round(t.height),
      inView: t.left >= -1 && t.right <= vw + 1 && t.top >= -1 && t.bottom <= vh + 1,
      on: top.getAttribute('data-on') === '1',
    };
  }
  window.scrollTo({ top: 0, behavior: 'instant' });

  // every link in the bar points at something that exists
  out.navMisses = [...document.querySelectorAll('.nav a')].filter(a => {
    const h = a.getAttribute('href') || '';
    if (h.charAt(0) !== '#') return false;
    return !document.querySelector(h);
  }).map(a => a.getAttribute('href'));

  // the home page carries a table of its own in the hero, the inner pages
  // carry the bar at their foot, and whichever one is here has to survive
  // every width: it is the only way to reach him from that page
  const bar = document.querySelector('.contactbar') || document.querySelector('.reach');
  if (!bar) { out.bar = null; return out; }
  const inner = bar.querySelector('.in') || bar;
  bar.scrollIntoView({ block: 'end', behavior: 'instant' });
  const bb = r(bar), inn = r(inner);
  const btns = [...bar.querySelectorAll('.btn, .seg')];
  out.bar = {
    w: Math.round(bb.width), h: Math.round(bb.height),
    inLeft: Math.round(inn.left), inRight: Math.round(inn.right),
    // fully inside the viewport, horizontally, after scrolling to it
    inView: inn.left >= -1 && inn.right <= vw + 1 &&
            bb.bottom <= vh + 1 && bb.top >= -1,
    count: btns.length,
    // Only what can actually be tapped has to be big enough to tap. The
    // location reads as one of these but is plain text, not a link, and
    // once it was shortened to two letters it failed a rule that was never
    // about it. Everything else below still measures all of them, since
    // being inside the box and not overlapping applies to text too.
    tiny: btns.filter(b => b.matches('a, button') || b.closest('a, button'))
      .filter(b => { const x = r(b); return x.width < 44 || x.height < 20; }).length,
    outside: btns.filter(b => {
      const x = r(b);
      return x.right > vw + 1 || x.left < -1 || x.right > inn.right + 1;
    }).length,
    overlapping: btns.some((b, i) => btns.slice(i + 1).some(c => {
      const a = r(b), d = r(c);
      return a.right > d.left + 1 && a.left < d.right - 1 &&
             a.bottom > d.top + 1 && a.top < d.bottom - 1;
    })),
    hidden: btns.filter(b => {
      const cs = getComputedStyle(b);
      return cs.visibility === 'hidden' || cs.display === 'none' ||
             parseFloat(cs.opacity) < 0.1;
    }).length,
  };
  return out;
}
"""


def checks(page, label, w, h, m, console, failed_requests):
    """Every rule, as (ok, message) pairs."""
    out = []
    add = lambda ok, msg: out.append((ok, msg))

    add(m["hscroll"] <= 1, "no sideways scroll (is %dpx)" % m["hscroll"])
    add(not m["spill"], "nothing hangs off the side (%s)" % ", ".join(m["spill"]))
    add(not m["clipped"], "no text cut off by its box (%s)" % ", ".join(m["clipped"]))
    add(not m["rowOverlap"], "profile labels clear of their values")

    for o in m["orgs"]:
        add(o["lines"] == 1,
            "%r sets on one line (%d)" % (o["text"], o["lines"]))
        add(o["overflow"] <= 0,
            "%r is not cut off by its column (%dpx over)" % (o["text"], o["overflow"]))

    add(m.get("railFree", True), "the page carries no scrollbar rail")
    add(m.get("navMisses") == [] or m.get("navMisses") is None,
        "every link in the bar lands somewhere (%s)" % ", ".join(m.get("navMisses") or []))

    if "coverGone" in m:
        add(m["coverGone"], "the block over the name has left")

    t = m.get("totop")
    if t:
        add(t["on"], "the way back to the top is offered once scrolled")
        add(t["h"] >= 40 and t["w"] >= 40,
            "the way back to the top is big enough to press (%dx%d)" % (t["w"], t["h"]))
        add(t["inView"], "the way back to the top is fully on screen")

    bar = m["bar"]
    if page == "index.html":
        add(bar is not None, "the page offers a way to get in touch")
    if bar:
        add(bar["h"] > 0 and bar["w"] > 0, "it has a size")
        add(bar["inView"], "all of it fits on screen once scrolled to")
        add(bar["count"] >= 3, "every way of reaching him is there (%d)" % bar["count"])
        add(bar["hidden"] == 0, "none of them is invisible (%d hidden)" % bar["hidden"])
        add(bar["outside"] == 0, "none of them overhangs its box (%d do)" % bar["outside"])
        add(not bar["overlapping"], "they do not overlap each other")
        add(bar["tiny"] == 0, "each is big enough to tap (%d too small)" % bar["tiny"])

    add(not console, "no console errors (%s)" % "; ".join(console[:2]))
    add(not failed_requests, "nothing failed to load (%s)" % ", ".join(failed_requests[:3]))
    return out


def serve(directory):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=directory, **k)

        def log_message(self, *a):
            pass

    httpd = socketserver.TCPServer(("127.0.0.1", 0), Quiet)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, "http://127.0.0.1:%d" % httpd.server_address[1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", help="test a deployed copy instead of this folder")
    ap.add_argument("--keep-going", action="store_true",
                    help="report every failure rather than stopping at the first page")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit("playwright is not installed:  pip install playwright && playwright install chromium")

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    httpd = None
    if args.url:
        base = args.url.rstrip("/")
    else:
        httpd, base = serve(root)

    chrome = None
    for c in ("/usr/bin/google-chrome", "/usr/bin/chromium"):
        if os.path.exists(c):
            chrome = c
            break

    failures, total = [], 0
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
        for page_name in PAGES:
            for w, h, label in SIZES:
                for vw, vh, orient in ((w, h, "portrait"), (h, w, "landscape")):
                    ctx = browser.new_page(viewport={"width": vw, "height": vh})
                    console, bad = [], []
                    ctx.on("console", lambda msg: console.append(msg.text)
                           if msg.type == "error" else None)
                    ctx.on("response", lambda r: bad.append("%s %d" % (r.url.split("/")[-1], r.status))
                           if r.status >= 400 else None)
                    ctx.goto("%s/%s" % (base, page_name))
                    ctx.wait_for_timeout(900)
                    m = ctx.evaluate(PROBE)
                    ctx.close()

                    # the font CDN is unreachable from a sandbox; that is the
                    # environment, not the page
                    console = [c for c in console
                               if "TUNNEL" not in c and "ERR_" not in c]

                    where = "%-13s %-9s %4dx%-4d %s" % (page_name, label, vw, vh, orient)
                    for ok, msg in checks(page_name, label, vw, vh, m, console, bad):
                        total += 1
                        if not ok:
                            failures.append("%s  %s" % (where, msg))
        browser.close()
    if httpd:
        httpd.shutdown()

    print("%d checks across %d pages x %d sizes x 2 orientations"
          % (total, len(PAGES), len(SIZES)))
    if failures:
        print("\n%d FAILED:\n" % len(failures))
        for f in failures:
            print("  " + f)
        return 1
    print("all passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
