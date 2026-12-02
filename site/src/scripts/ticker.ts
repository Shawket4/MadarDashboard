// The site's one clock: a single requestAnimationFrame loop that runs only while something
// is subscribed (a count, a swinging badge, the walkthrough, the beams' light). Nothing else
// in the site calls requestAnimationFrame (scripts/lint.mjs).
type Frame = (dt: number, now: number) => void;
const subscribers = new Set<Frame>();
let last = 0;
let running = false;

function loop(now: number) {
  // A background tab or a long task: never hand anyone a step longer than a tenth of a second.
  const dt = Math.min(0.1, last ? (now - last) / 1000 : 1 / 60);
  last = now;
  for (const fn of [...subscribers]) fn(dt, now);
  if (subscribers.size) requestAnimationFrame(loop);
  else running = false;
}

/** Calls `fn` every frame with the seconds since the last one, until the returned function is called. */
export function onFrame(fn: Frame): () => void {
  subscribers.add(fn);
  if (!running) {
    running = true;
    last = 0;
    requestAnimationFrame(loop);
  }
  return () => void subscribers.delete(fn);
}

/** Runs `fn` once, on the next frame: for work that follows a burst of events (scroll, resize). */
export function nextFrame(fn: () => void): () => void {
  let pending = false;
  return () => {
    if (pending) return;
    pending = true;
    const stop = onFrame(() => {
      stop();
      pending = false;
      fn();
    });
  };
}
