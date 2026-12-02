import { describe, expect, it } from "vitest";
import { initial, reduce, HOLD_MS, type Stepper } from "@/lib/stepper";

const beats = [1000, 1000, 1000];
const tick = (s: Stepper, ms: number) => reduce(s, { type: "tick", ms }, beats);

describe("a walkthrough that plays its steps", () => {
  it("starts on the first step, looping, waiting to be seen", () => {
    expect(initial(3)).toEqual({ step: 0, count: 3, auto: true, seen: false, elapsed: 0 });
  });
  it("does not move while it is off screen", () => {
    expect(tick(initial(3), 5000)).toEqual(initial(3));
  });
  it("moves on when a step's time is up", () => {
    let s = reduce(initial(3), { type: "seen", on: true }, beats);
    s = tick(s, 999);
    expect(s.step).toBe(0);
    s = tick(s, 1);
    expect(s).toMatchObject({ step: 1, elapsed: 0 });
  });
  it("holds the last step a while, then starts again", () => {
    let s: Stepper = { ...initial(3), seen: true, step: 2 };
    s = tick(s, 1000);
    expect(s.step).toBe(2);
    s = tick(s, HOLD_MS - 1);
    expect(s.step).toBe(2);
    s = tick(s, 1);
    expect(s).toMatchObject({ step: 0, elapsed: 0 });
  });
  it("a picked step is shown from its start and held: the loop stops", () => {
    let s: Stepper = { ...initial(3), seen: true, elapsed: 400 };
    s = reduce(s, { type: "go", step: 2 }, beats);
    expect(s).toMatchObject({ step: 2, auto: false, elapsed: 0 });
    expect(tick(s, 60000).step).toBe(2);
  });
  it("ignores a step that is not there", () => {
    const s = { ...initial(3), seen: true };
    expect(reduce(s, { type: "go", step: 7 }, beats)).toEqual(s);
    expect(reduce(s, { type: "go", step: -1 }, beats)).toEqual(s);
  });
  it("the button pauses and plays the loop; playing carries on from the step on show", () => {
    let s: Stepper = { ...initial(3), seen: true, step: 1, elapsed: 300 };
    s = reduce(s, { type: "toggle" }, beats);
    expect(s.auto).toBe(false);
    expect(tick(s, 5000).step).toBe(1);
    s = reduce(s, { type: "toggle" }, beats);
    expect(s).toMatchObject({ auto: true, step: 1 });
    expect(tick(s, 1000).step).toBe(2);
  });
  it("pauses off screen and carries on when back", () => {
    let s: Stepper = { ...initial(3), seen: true, elapsed: 600 };
    s = reduce(s, { type: "seen", on: false }, beats);
    expect(tick(s, 9000).elapsed).toBe(600);
    s = reduce(s, { type: "seen", on: true }, beats);
    expect(tick(s, 400).step).toBe(1);
  });
  it("a long gap between ticks moves one step, not many", () => {
    const s = tick({ ...initial(3), seen: true }, 10_000);
    expect(s.step).toBe(1);
  });
});
