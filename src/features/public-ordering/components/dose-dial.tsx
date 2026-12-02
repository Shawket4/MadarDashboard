import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import { fmtMoney } from "@/lib/format";

import { fmtTicks, holdTicks, ticksToAmount, type DoseRule } from "../dose";

interface DoseDialProps {
  /** The dose group's name: what the dial is called. */
  label: string;
  rule: DoseRule;
  /** Where the dial stands, in ticks; always inside the rule. */
  ticks: number;
  /** Move by this many steps (negative = less). `Infinity` / `-Infinity` go to the ends. */
  onStep: (steps: number) => void;
  /** What the dose adds to one unit of the line, piastres; absent when it is not known or not shown. */
  charge?: number;
}

/** How long a press is held before it repeats, then how often. */
const HOLD_DELAY_MS = 400;
const HOLD_EVERY_MS = 90;
/** Page Up / Page Down move this many steps. */
const PAGE_STEPS = 5;

/**
 * The dose dial: a large stepper for a phone, the amount and its unit between
 * less and more. A tap moves one step; holding repeats. By keyboard the amount
 * is a spinbutton: Up/Down a step, Page Up/Down five, Home/End the ends. It can
 * only ever stand inside the rule, on its step. The figure stays left-to-right
 * in Arabic; the buttons follow the page's direction.
 */
export function DoseDial({ label, rule, ticks, onStep, charge }: DoseDialProps) {
  const { t } = useTranslation();
  const amount = fmtTicks(ticks, rule.decimals);
  const text = rule.unit ? `${amount} ${rule.unit}` : amount;
  // The ends the dial can actually reach (the top is the last step at or under the most).
  const least = holdTicks(rule, rule.min);
  const most = holdTicks(rule, rule.max);

  const hold = useHoldRepeat(onStep);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowUp: 1,
      ArrowDown: -1,
      PageUp: PAGE_STEPS,
      PageDown: -PAGE_STEPS,
      Home: -Infinity,
      End: Infinity,
    };
    const n = steps[e.key];
    if (n === undefined) return;
    e.preventDefault();
    onStep(n);
  };

  const button =
    "grid size-12 shrink-0 touch-manipulation select-none place-items-center rounded-full border border-border/70 bg-card text-foreground transition-colors hover:border-brand/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 px-3 py-2.5">
      <button
        type="button"
        className={button}
        disabled={ticks <= least}
        aria-label={t("order.dose.less", { name: label, defaultValue: "Less {{name}}" })}
        {...hold(-1)}
      >
        <Minus className="size-5" aria-hidden />
      </button>
      <div
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={ticksToAmount(ticks, rule.decimals)}
        aria-valuemin={ticksToAmount(least, rule.decimals)}
        aria-valuemax={ticksToAmount(most, rule.decimals)}
        aria-valuetext={text}
        onKeyDown={onKeyDown}
        className="min-w-0 flex-1 rounded-xl py-1 text-center focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="flex items-baseline justify-center gap-1.5">
          <span dir="ltr" className="text-3xl font-bold leading-none tabular-nums">
            {amount}
          </span>
          {rule.unit ? <span className="text-sm font-medium text-muted-foreground">{rule.unit}</span> : null}
        </span>
        {charge !== undefined && charge > 0 ? (
          <span className={cn("mt-1 block text-xs font-medium text-muted-foreground tabular-nums")}>+{fmtMoney(charge)}</span>
        ) : null}
      </div>
      <button
        type="button"
        className={button}
        disabled={ticks >= most}
        aria-label={t("order.dose.more", { name: label, defaultValue: "More {{name}}" })}
        {...hold(1)}
      >
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  );
}

/**
 * A button that steps once on a tap and keeps stepping while it is held. The
 * click does the single step (so the keyboard and assistive taps work as ever);
 * a hold that already repeated swallows the click that ends it.
 */
function useHoldRepeat(onStep: (steps: number) => void) {
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeated = useRef(false);
  const stop = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  return (dir: 1 | -1) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      repeated.current = false;
      stop();
      const tick = () => {
        repeated.current = true;
        step.current(dir);
        timer.current = setTimeout(tick, HOLD_EVERY_MS);
      };
      timer.current = setTimeout(tick, HOLD_DELAY_MS);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => {
      stop();
      if (repeated.current) repeated.current = false;
      else step.current(dir);
    },
  });
}
