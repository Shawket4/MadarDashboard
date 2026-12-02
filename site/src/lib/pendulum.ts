/**
 * A crew badge on its lanyard (free/CrewBadge.astro): it falls in from above on a stiff
 * spring, then swings like a damped pendulum. One step of that physics; scripts/crew.ts
 * runs it each frame while the badge is on screen. Angles in degrees, distances in px. Pure.
 */
import { clamp } from "./math.ts";

export interface Swing {
  /** Angle from hanging straight, degrees. */
  a: number;
  /** Degrees a second. */
  v: number;
  /** Height above its place, px (negative: above). */
  y: number;
  vy: number;
  /** Still falling in. */
  falling: boolean;
}
export const HANGING: Swing = { a: 0, v: 0, y: 0, vy: 0, falling: false };

/** The swing's pace (0.42 Hz) and how quickly it dies down. */
const K = (2 * Math.PI * 0.42) ** 2;
const DAMPING = 1.1;
/** The fall: a stiff, slightly underdamped spring to its place. */
const FALL_K = 170;
const FALL_DAMPING = 13;
/** As far as it ever swings, and as far as a hand can pull it. */
const MAX = 40;
const MAX_HELD = 38;
/** The longest step taken at once: a long frame is cut into steps this size. */
const STEP = 1 / 60;

function tick(s: Swing, dt: number, held: boolean): Swing {
  let { a, v, y, vy, falling } = s;
  if (falling) {
    vy += (-FALL_K * y - FALL_DAMPING * vy) * dt;
    y += vy * dt;
    if (y >= 0 && vy > 0) {
      falling = false;
      y = 0;
      vy = 0;
    }
  }
  if (!held) {
    v += (-K * a - DAMPING * v) * dt;
    a = clamp(a + v * dt, -MAX, MAX);
  }
  return { a, v, y, vy, falling };
}

/** The badge `dt` seconds on. A hand holding it keeps its angle. */
export function stepSwing(s: Swing, dt: number, held: boolean): Swing {
  if (atRest(s) && !held) return s;
  let next = s;
  for (let left = Math.min(dt, 0.25); left > 1e-9; left -= STEP) next = tick(next, Math.min(STEP, left), held);
  return next;
}

/** Hanging still: nothing left to draw. */
export const atRest = (s: Swing): boolean => !s.falling && Math.abs(s.a) <= 0.02 && Math.abs(s.v) <= 0.05 && s.y === 0;

/** The angle of a hand at (x, y) about the lanyard's top (px, py), held to what the lanyard allows. */
export const angleTo = (px: number, py: number, x: number, y: number): number => clamp((Math.atan2(x - px, y - py) * 180) / Math.PI, -MAX_HELD, MAX_HELD);
