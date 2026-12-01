/* Whether this site honours the visitor's "reduce motion" setting.

   ALWAYS = true runs every animation regardless of what the operating
   system asks for: the text decoding in, the history list sliding, the
   logo drawing itself, the background tiles.

   Worth knowing what that overrides. The setting is not a taste; it is
   the switch people turn on because movement on screen makes them ill -
   vestibular disorders, migraine, motion sensitivity - and the browser
   is passing on a request they made deliberately. Turning it off here
   means they get the animations anyway.

   Set ALWAYS to false to hand the decision back, which is the one line
   it takes. Nothing else in the site reads the media query directly:
   the JavaScript asks reducedMotion(), and the stylesheet's two
   reduced-motion rules are scoped to html:not([data-motion="always"]),
   so both follow this file.

   With scripting off the attribute is never set and the setting is
   honoured, which is the safe way round. */
(function () {
  "use strict";

  var ALWAYS = true;

  window.reducedMotion = function () {
    if (ALWAYS) { return false; }
    return !!(window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };

  if (ALWAYS) {
    document.documentElement.setAttribute("data-motion", "always");
  }
}());
