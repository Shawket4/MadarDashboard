// The Foodics walkthrough (home/Foodics.astro): it loops through its steps while it is on
// screen; a step (in the list, or the stepper) shows that step and holds it; the button
// pauses or plays the loop. The behaviour is lib/stepper.ts, a pure state machine; this
// feeds it time and clicks and paints its state: the scene's data-step, the lit step, the
// stepper. With motion only: otherwise the scene stays on its last step, as rendered.
import { initial, reduce, type Stepper, type StepperEvent } from "@/lib/stepper";
import { onFrame } from "./ticker";
import { watchScreen } from "./seen";

/** How long each step shows, ms. */
export const BEATS = [2600, 2400, 2400, 3000, 3400] as const;

export function initWalkthrough(box: HTMLElement): (event: StepperEvent) => Stepper {
  const stage = box.querySelector<HTMLElement>("[data-stage]");
  const steps = Array.from(box.querySelectorAll<HTMLElement>("[data-walk-step]"));
  const controls = box.querySelector<HTMLElement>("[data-walk-controls]");
  const toggle = box.querySelector<HTMLButtonElement>("[data-walk-toggle]");
  const dots = Array.from(box.querySelectorAll<HTMLButtonElement>("[data-walk-go]"));
  let state = initial(steps.length);
  let stop: (() => void) | null = null;

  const paint = () => {
    if (stage) {
      stage.dataset.step = String(state.step);
      stage.style.setProperty("--step", String(state.step));
    }
    steps.forEach((s, i) => s.toggleAttribute("data-active", i === state.step));
    dots.forEach((d, i) => (i === state.step ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")));
    if (toggle) {
      toggle.toggleAttribute("data-paused", !state.auto);
      toggle.setAttribute("aria-label", (state.auto ? toggle.dataset.pause : toggle.dataset.play) ?? "");
    }
  };
  const send = (event: StepperEvent): Stepper => {
    const before = state;
    state = reduce(state, event, BEATS);
    if (state !== before && (state.step !== before.step || state.auto !== before.auto || event.type !== "tick")) paint();
    // The clock runs only while the loop does.
    const run = state.auto && state.seen;
    if (run && !stop) stop = onFrame((dt) => void send({ type: "tick", ms: dt * 1000 }));
    else if (!run && stop) {
      stop();
      stop = null;
    }
    return state;
  };

  toggle?.addEventListener("click", () => send({ type: "toggle" }));
  dots.forEach((d) => d.addEventListener("click", () => send({ type: "go", step: Number(d.dataset.walkGo) })));
  // A step in the list picks it too, unless the click was on its link.
  steps.forEach((s, i) => s.addEventListener("click", (e) => void (!(e.target as Element).closest("a") && send({ type: "go", step: i }))));
  if (stage) watchScreen(stage, (on) => send({ type: "seen", on }));
  if (controls) controls.hidden = false;
  box.setAttribute("data-walk-live", "");
  paint();
  return send;
}
