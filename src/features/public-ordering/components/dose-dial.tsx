import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import { fmtMoney } from "@/lib/format";

import { fmtShort, fmtTicks, holdTicks, stopLabel, ticksToAmount, unitIn, type DoseRule, type DoseStop } from "../dose";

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
  /** The highest the dial reaches for this line, in ticks (the size's own ceiling); the group's most when absent. */
  max?: number;
  /** An optional dose nobody has touched yet: the dial reads "Not set" (it still moves from where it opens, and
   * both buttons work: a first press against an end sets the dose there, so "none" is one tap at a start of 0). */
  unset?: boolean;
  /** The named stop the dial sits on, read under the amount ("Mazboot"). */
  caption?: string;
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
 * in Arabic; the buttons follow the page's direction. The unit is the rule's
 * Arabic word in Arabic where it has one ("معلقة"), else its own.
 */
export function DoseDial({ label, rule, ticks, onStep, charge, max, unset = false, caption }: DoseDialProps) {
  const { t, i18n } = useTranslation();
  const unit = unitIn(rule, i18n.resolvedLanguage ?? i18n.language ?? "en");
  const amount = fmtTicks(ticks, rule.decimals);
  const notSet = t("order.dose.notSet", "Not set");
  const text = unset ? notSet : [unit ? `${amount} ${unit}` : amount, caption].filter(Boolean).join(", ");
  // The ends the dial can actually reach (the top is the last step at or under the most, or the size's own ceiling).
  const least = holdTicks(rule, rule.min);
  const most = max ?? holdTicks(rule, rule.max);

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
        disabled={!unset && ticks <= least}
        aria-label={t("order.dose.less", { name: label, defaultValue: "Less {{name}}" })}
        {...hold(-1)}
      >
        <Minus className="size-5" aria-hidden />
      </button>
      <div
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={unset ? undefined : ticksToAmount(ticks, rule.decimals)}
        aria-valuemin={ticksToAmount(least, rule.decimals)}
        aria-valuemax={ticksToAmount(most, rule.decimals)}
        aria-valuetext={text}
        onKeyDown={onKeyDown}
        className="min-w-0 flex-1 rounded-xl py-1 text-center focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {unset ? (
          <span className="block py-1 text-lg font-semibold leading-none text-muted-foreground">{notSet}</span>
        ) : (
          <span className="flex items-baseline justify-center gap-1.5">
            <span dir="ltr" className="text-3xl font-bold leading-none tabular-nums">
              {amount}
            </span>
            {unit ? <span className="text-sm font-medium text-muted-foreground">{unit}</span> : null}
          </span>
        )}
        {caption && !unset ? <span className="mt-1 block text-xs font-semibold text-brand">{caption}</span> : null}
        {charge !== undefined && charge > 0 ? (
          <span className={cn("mt-1 block text-xs font-medium text-muted-foreground tabular-nums")}>+{fmtMoney(charge)}</span>
        ) : null}
      </div>
      <button
        type="button"
        className={button}
        disabled={!unset && ticks >= most}
        aria-label={t("order.dose.more", { name: label, defaultValue: "More {{name}}" })}
        {...hold(1)}
      >
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  );
}

interface DoseStopChipsProps {
  /** The dose group's name, for the chips' group label ("Sugar levels"). */
  label: string;
  rule: DoseRule;
  /** The stops this line may jump to (under the size's ceiling), least first. */
  stops: DoseStop[];
  /** The stop the dial sits on, when the customer has set it. */
  active: number | null;
  /** Jump the dial to this many ticks. */
  onPick: (ticks: number) => void;
  /** An optional dose that has been set: the way back to "not set". */
  onClear?: () => void;
}

/**
 * The named stops as chips under the dial ("Sada", "Mazboot 1 tsp"): a tap
 * jumps the dial there, and the dial still dials any amount between. The
 * stop's Arabic name, and the unit's Arabic word, in Arabic. An optional dose
 * that has been set offers "Clear", back to none.
 */
export function DoseStopChips({ label, rule, stops, active, onPick, onClear }: DoseStopChipsProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? i18n.language ?? "en";
  const unit = unitIn(rule, lang);
  if (stops.length === 0 && !onClear) return null;
  return (
    <div role="group" aria-label={t("order.dose.stops", { name: label, defaultValue: "{{name}} levels" })} className="mt-2 flex flex-wrap items-center gap-2">
      {stops.map((s) => {
        const on = active === s.amount;
        return (
          <button
            key={s.amount}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(s.amount)}
            className={cn(
              "inline-flex touch-manipulation items-baseline gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-[color,background-color,border-color,box-shadow]",
              on ? "border-brand bg-brand text-brand-foreground shadow-sm" : "border-border/70 bg-card hover:border-brand/40",
            )}
          >
            <span>{stopLabel(s, lang)}</span>
            {/* "1 tsp" reads left to right; "1 معلقة" right to left, the figure first. */}
            <span dir="auto" className={cn("text-xs tabular-nums", on ? "opacity-90" : "text-muted-foreground")}>
              {[fmtShort(s.amount, rule.decimals), unit].filter(Boolean).join(" ")}
            </span>
          </button>
        );
      })}
      {onClear ? (
        <button
          type="button"
          onClick={onClear}
          className="ms-auto rounded-full px-2 py-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          {t("order.dose.clear", "Clear")}
        </button>
      ) : null}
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
