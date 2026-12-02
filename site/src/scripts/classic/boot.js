// Runs in <head>, before the page paints (a classic, render-blocking file, kept out of the
// HTML so the site's CSP can say script-src 'self'). It only marks <html>; it hides nothing.
//   .js      scripts run
//   .motion  motion is allowed (not prefers-reduced-motion)
//   .m       arriving fresh (from outside, or a reload): the first screen plays its entrance
//            (styles/motion.css). A click from another page of this site is brought in by
//            the page transition instead ("soft": data-soft).
(function (d) {
  d.classList.add("js");
  var motion = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (motion) d.classList.add("motion");
  var soft = false;
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    soft = !!document.referrer && document.referrer.indexOf(location.origin + "/") === 0 && !(nav && nav.type === "reload");
  } catch (e) {}
  if (soft) d.setAttribute("data-soft", "");
  if (motion && !soft) d.classList.add("m");
  // A page transition the browser skips (a second click mid-transition, a hidden tab) rejects
  // its promises, and nothing else holds them: catch them, so a skipped one is not an error.
  var quiet = function (e) {
    var vt = e.viewTransition;
    if (!vt) return;
    var no = function () {};
    if (vt.ready) vt.ready.catch(no);
    if (vt.finished) vt.finished.catch(no);
    if (vt.updateCallbackDone) vt.updateCallbackDone.catch(no);
  };
  window.addEventListener("pagereveal", quiet);
  window.addEventListener("pageswap", quiet);
})(document.documentElement);
