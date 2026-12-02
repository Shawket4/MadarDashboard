/**
 * A walkthrough that plays its steps (the Foodics scene, home/Foodics.astro): it loops
 * while it is on screen, each step for its own time, the last one held a while before it
 * starts again. Picking a step shows that step and holds it (the loop stops); the button
 * pauses or plays the loop. The whole behaviour as one pure function of state and event;
 * scripts/walkthrough.ts feeds it time and clicks and paints the state.
 */
export interface Stepper {
  /** The step on show. */
  step: number;
  count: number;
  /** Looping by itself (false once a step is picked or pause is pressed). */
  auto: boolean;
  /** On screen. */
  seen: boolean;
  /** How long the step on show has played, ms. */
  elapsed: number;
}
export type StepperEvent = { type: "tick"; ms: number } | { type: "go"; step: number } | { type: "toggle" } | { type: "seen"; on: boolean };

/** How long the last step holds before the loop starts again. */
export const HOLD_MS = 2400;

export const initial = (count: number): Stepper => ({ step: 0, count, auto: true, seen: false, elapsed: 0 });

/** The state after an event. `beats`: each step's length, ms. */
export function reduce(s: Stepper, event: StepperEvent, beats: readonly number[]): Stepper {
  switch (event.type) {
    case "seen":
      return { ...s, seen: event.on };
    case "toggle":
      return { ...s, auto: !s.auto };
    case "go":
      return event.step >= 0 && event.step < s.count ? { ...s, step: event.step, auto: false, elapsed: 0 } : s;
    case "tick": {
      if (!s.auto || !s.seen) return s;
      const last = s.step === s.count - 1;
      const length = (beats[s.step] ?? 0) + (last ? HOLD_MS : 0);
      const elapsed = s.elapsed + event.ms;
      return elapsed >= length ? { ...s, step: last ? 0 : s.step + 1, elapsed: 0 } : { ...s, elapsed };
    }
  }
}
