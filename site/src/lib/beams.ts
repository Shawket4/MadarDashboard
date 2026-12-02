/**
 * The "one ledger" diagram (kit/LedgerBeams.astro): a curve from each input to the ledger
 * and from the ledger to each output, and a band of light that travels along each. The
 * geometry only; scripts/beams.ts measures the nodes and draws. Pure, no imports.
 */
export type Point = { x: number; y: number };

/** from → to, and a lane that spreads the curves apart and staggers their light. */
export const BEAMS: readonly { from: string; to: string; lane: number }[] = [
  { from: "till", to: "ledger", lane: 0 },
  { from: "ordering", to: "ledger", lane: 1 },
  { from: "inventory", to: "ledger", lane: 2 },
  { from: "loyalty", to: "ledger", lane: 3 },
  { from: "ledger", to: "dashboard", lane: 1 },
  { from: "ledger", to: "exports", lane: 2 },
  { from: "ledger", to: "basira", lane: 3 },
];

/** How far a lane bows its curve, px. */
const BOW = 26;
/** The light's length, as a share of the beam. */
const BAND = 0.3;

/** A node's middle, measured from the frame's corner. */
export const centreIn = (rect: { left: number; top: number; width: number; height: number }, frame: { left: number; top: number }): Point => ({
  x: rect.left - frame.left + rect.width / 2,
  y: rect.top - frame.top + rect.height / 2,
});

/** The curve from `a` to `b`: a quadratic whose control point is bowed by the lane. */
export function beamPath(a: Point, b: Point, lane: number): string {
  const bow = (lane - 1.5) * BOW;
  return `M ${a.x},${a.y} Q ${(a.x + b.x) / 2},${a.y - bow} ${b.x},${b.y}`;
}

/** The light at `t` (0 at the start, 1 at the end): a gradient's head (x1, y1) and tail (x2, y2). */
export function lightBand(a: Point, b: Point, t: number): { x1: number; y1: number; x2: number; y2: number } {
  const x1 = a.x + (b.x - a.x) * t;
  const y1 = a.y + (b.y - a.y) * t;
  return { x1, y1, x2: x1 - (b.x - a.x) * BAND, y2: y1 - (b.y - a.y) * BAND };
}
