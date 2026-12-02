// Figures that count up as they come in (kit/CountUp.astro), and the stage clocks that run
// up to their hour (home/Stage.astro). The page renders the final value; with motion this
// counts to it once, the first time it is seen (the arithmetic: lib/math.ts).
import { countAt, clockAt } from "@/lib/math";
import { onFrame } from "./ticker";
import { whenSeen } from "./seen";

/** Runs `write(t)` with t from 0 to 1 over `seconds`, after `delay` seconds. */
function play(seconds: number, delay: number, write: (t: number) => void): void {
  let at = -delay;
  write(0);
  const stop = onFrame((dt) => {
    at += dt;
    const t = seconds > 0 ? Math.min(1, Math.max(0, at) / seconds) : 1;
    write(t);
    if (t >= 1) stop();
  });
}

export function initCounts(root: ParentNode, seconds: number): void {
  for (const el of root.querySelectorAll<HTMLElement>("[data-count]")) {
    const target = Number(el.dataset.count ?? 0);
    const decimals = Number(el.dataset.decimals ?? 0);
    whenSeen(el, () => play(seconds, Number(el.dataset.delay ?? 0), (t) => void (el.textContent = countAt(target, t, decimals))));
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-clock]")) {
    const target = el.dataset.clock ?? "00:00";
    // Only a clock that is still below the screen: one already on show stays as it reads.
    if (el.getBoundingClientRect().top < window.innerHeight) continue;
    whenSeen(el, () => play(seconds, 0, (t) => void (el.textContent = clockAt(target, t))));
  }
}
