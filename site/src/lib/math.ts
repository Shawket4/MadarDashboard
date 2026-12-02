/**
 * The arithmetic behind the site's motion, kept apart from the DOM so it can be tested:
 * the scripts in src/scripts/ apply these to elements. Pure, no imports.
 */
import { fmtNumber, pad2 } from "./text.ts";

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** How far `v` is from `a` to `b`, 0 to 1. */
export const progress = (v: number, a: number, b: number): number => (a === b ? 1 : clamp((v - a) / (b - a), 0, 1));

/** The site's arrival curve (--ease-out-expo), as a function. */
export const easeOutExpo = (t: number): number => (t >= 1 ? 1 : t <= 0 ? 0 : 1 - 2 ** (-10 * t));

/**
 * The delays of `count` things arriving together: a `step` apart, the whole run squeezed
 * into `cap` seconds when there are many.
 */
export function staggerDelays(count: number, step: number, cap: number): number[] {
  const gap = count > 0 ? Math.min(step, cap / count) : 0;
  return Array.from({ length: count }, (_, i) => i * gap);
}

/** A figure counting up to `target`: what it reads at `t` (0 to 1), eased, to `decimals` places. */
export const countAt = (target: number, t: number, decimals: number): string => fmtNumber(target * easeOutExpo(clamp(t, 0, 1)), decimals);

/** Minutes since midnight as a clock: 420 → "07:00". */
export const clockText = (minutes: number): string => `${pad2(Math.floor(minutes / 60) % 24)}:${pad2(minutes % 60)}`;

/** A stage's clock running up to its hour from three hours before, in steps of five minutes. */
export function clockAt(target: string, t: number): string {
  const [h = 0, m = 0] = target.split(":").map(Number);
  const end = h * 60 + m;
  const start = Math.max(0, end - 180);
  return clockText(Math.round(lerp(start, end, easeOutExpo(clamp(t, 0, 1))) / 5) * 5);
}

/** A CSS time ("0.95s", "70ms") in seconds; NaN when it is not one. */
export function parseTime(raw: string): number {
  const m = /^\s*(-?\d*\.?\d+)(ms|s)\s*$/.exec(raw);
  return m ? Number(m[1]) / (m[2] === "ms" ? 1000 : 1) : NaN;
}
