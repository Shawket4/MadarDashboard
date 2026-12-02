/**
 * A strip of screens the visitor scrolls sideways (media/Gallery.astro): which one it is
 * on, stepping to the next, the ends. The strip itself is the browser's own scrolling with
 * snap points; this is the arithmetic for its buttons, dots and counter. Pure;
 * scripts/gallery.ts applies it.
 */
import { clamp } from "./math.ts";
import { pad2 } from "./text.ts";

/** The index of the value nearest `target` (the screen whose middle is nearest the strip's). */
export function nearest(centres: readonly number[], target: number): number {
  let best = 0;
  let gap = Infinity;
  centres.forEach((c, i) => {
    const d = Math.abs(c - target);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/** One step from `index`, held to the strip's ends. */
export const stepIndex = (index: number, delta: number, count: number): number => (count > 0 ? clamp(index + delta, 0, count - 1) : 0);

export const edges = (index: number, count: number): { atStart: boolean; atEnd: boolean } => ({ atStart: index <= 0, atEnd: index >= count - 1 });

/** "01 / 04" */
export const counterText = (index: number, count: number): string => `${pad2(index + 1)} / ${pad2(count)}`;
