/**
 * Where a crew character looks: its pupils follow the pointer. Pure; scripts/crew.ts
 * applies it to the figures on screen.
 */
import type { Point } from "./beams.ts";

/**
 * The direction to the pointer from a figure's face, each part -1 to 1: full travel from
 * about a character's width away; closer, the eyes ease to the middle.
 */
export function gaze(pointer: Point, rect: { left: number; top: number; width: number; height: number }): { dx: number; dy: number } {
  const x = pointer.x - (rect.left + rect.width / 2);
  const y = pointer.y - (rect.top + rect.height * 0.45);
  const d = Math.hypot(x, y);
  if (d === 0) return { dx: 0, dy: 0 };
  const k = Math.min(1, d / Math.max(rect.width, 80));
  return { dx: (x / d) * k, dy: (y / d) * k };
}

/** The pupils' move, in the artwork's units: at most 3 across and 2.4 down. */
export const pupilTransform = (dx: number, dy: number): string => `translate(${(dx * 3).toFixed(2)}px, ${(dy * 2.4).toFixed(2)}px)`;
