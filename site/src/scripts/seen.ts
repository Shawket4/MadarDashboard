// Whether something is on screen: the site's one use of IntersectionObserver (scripts/lint.mjs).
// Where a browser has none, things simply count as seen.

/** Calls `cb` once, when `el` comes onto the screen (or the page is already past it). */
export function whenSeen(el: Element, cb: () => void, rootMargin = "0px 0px -8% 0px"): void {
  if (!("IntersectionObserver" in window)) return void cb();
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry || !(entry.isIntersecting || entry.boundingClientRect.bottom < 0)) return;
      io.disconnect();
      cb();
    },
    { rootMargin },
  );
  io.observe(el);
}

/** Calls `cb` whenever `el` comes onto or leaves the screen. `above`: it has scrolled past (or is on screen). */
export function watchScreen(el: Element, cb: (on: boolean, above: boolean) => void): void {
  if (!("IntersectionObserver" in window)) return void cb(true, true);
  new IntersectionObserver(([entry]) => {
    if (entry) cb(entry.isIntersecting, entry.isIntersecting || entry.boundingClientRect.top < 0);
  }).observe(el);
}
