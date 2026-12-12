import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";

import type { DoseStop, GroupAmount } from "@/data/api/generated/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberField } from "@/components/inputs";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import { cn } from "@/lib/utils";

import { amountPlaces, fmtAmount } from "./dose";
import {
  BLANK_STOP,
  LONGEST_STOP_LABEL,
  MOST_STOPS,
  stopIssues,
  stopsBody,
  stopsDraftOf,
  stopsLine,
  type DialRule,
  type StopDraft,
  type StopIssue,
  type StopMessages,
} from "./dose-stops";

/** The named stops' check words, translated (shared keys with the Flutter dashboard). */
export function useStopMessages(): StopMessages {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      required: t("menu.dose.errors.required", "Enter a number."),
      name: t("menu.dose.stops.errors.name", "Each stop needs a name."),
      tooLong: t("menu.dose.stops.errors.tooLong", "40 characters at most."),
      range: (min, max) => t("menu.dose.stops.errors.range", { min, max, defaultValue: "Must be between {{min}} and {{max}}." }),
      step: (step) => t("menu.dose.stops.errors.step", { step, defaultValue: "Must be on the dial's step of {{step}}." }),
      duplicate: t("menu.dose.stops.errors.duplicate", "Another stop is on this amount."),
      tooMany: t("menu.dose.stops.errors.tooMany", "A dial has at most 12 named stops."),
    }),
    [t],
  );
}

/** "From the organisation" / "This branch" / "This drink" / "No named stops". */
export function useSourceLabel() {
  const { t } = useTranslation();
  return (source: string, empty: boolean): string =>
    source === "drink"
      ? t("menu.dose.stops.fromDrink", "This drink")
      : source === "branch"
        ? t("menu.dose.stops.fromBranch", "This branch")
        : source === "organisation" && !empty
          ? t("menu.dose.stops.fromOrg", "From the organisation")
          : t("menu.dose.stops.none", "No named stops");
}

/** An amount of `rule` with its unit word: "1 tsp", "17.5 g". */
const amountWithUnit = (rule: Pick<GroupAmount, "decimals" | "unit">) => (n: number) => {
  const unit = rule.unit?.trim();
  const text = fmtAmount(n, amountPlaces(rule));
  return unit ? `${text} ${unit}` : text;
};

interface RowsProps {
  rule: DialRule & Pick<GroupAmount, "unit">;
  value: StopDraft[];
  onChange: (next: StopDraft[]) => void;
  /** The message beside a row's field, if any. */
  errorOf?: (index: number, field: "label" | "label_ar" | "amount") => string | undefined;
  /** A message about the list as a whole (more than 12). */
  listError?: string;
  disabled?: boolean;
}

/**
 * The rows of a named-stops list: the English name, the Arabic name and the
 * amount on the dial, each removable, and "Add a stop" (at most 12). A
 * controlled list: the caller holds the rows and says what is wrong where.
 */
export function StopRows({ rule, value, onChange, errorOf, listError, disabled }: RowsProps) {
  const { t } = useTranslation();
  const places = amountPlaces(rule);
  const unit = rule.unit?.trim() || undefined;
  const set = (i: number, patch: Partial<StopDraft>) => onChange(value.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const nameLabel = t("menu.dose.stops.name", "Name");
  const arLabel = t("menu.groups.editor.arabicName", "Arabic name");
  const amountLabel = t("menu.dose.stops.amount", "Amount");

  return (
    <div className="space-y-2">
      {value.length > 0 ? (
        <ul className="space-y-2">
          {value.map((row, i) => {
            const err = (field: "label" | "label_ar" | "amount") => errorOf?.(i, field);
            return (
              <li key={i} role="group" aria-label={`${t("menu.dose.stops.title", "Named stops")} ${i + 1}`} className="grid grid-cols-[1fr_1fr_7rem_auto] items-start gap-2">
                <div className="space-y-1">
                  <Input
                    aria-label={nameLabel}
                    placeholder={nameLabel}
                    value={row.label}
                    maxLength={LONGEST_STOP_LABEL + 10}
                    disabled={disabled}
                    aria-invalid={!!err("label")}
                    onChange={(e) => set(i, { label: e.target.value })}
                  />
                  {err("label") ? <p className="text-xs text-destructive">{err("label")}</p> : null}
                </div>
                <div className="space-y-1">
                  <Input
                    dir="rtl"
                    aria-label={arLabel}
                    placeholder={arLabel}
                    value={row.label_ar}
                    maxLength={LONGEST_STOP_LABEL + 10}
                    disabled={disabled}
                    aria-invalid={!!err("label_ar")}
                    onChange={(e) => set(i, { label_ar: e.target.value })}
                  />
                  {err("label_ar") ? <p className="text-xs text-destructive">{err("label_ar")}</p> : null}
                </div>
                <div className="space-y-1">
                  {/* One place is always typeable: 0.5 on a whole-number dial is refused in words, never rounded away. */}
                  <NumberField
                    aria-label={amountLabel}
                    value={row.amount}
                    onChange={(n) => set(i, { amount: n })}
                    min={rule.min ?? 0}
                    max={rule.max}
                    step={rule.step ?? 1}
                    decimals={1}
                    minDecimals={places}
                    allowEmpty
                    suffix={unit}
                    unitWord={unit}
                    disabled={disabled}
                    invalid={!!err("amount")}
                  />
                  {err("amount") ? <p className="text-xs text-destructive">{err("amount")}</p> : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 text-muted-foreground"
                  aria-label={t("menu.dose.stops.remove", "Remove this stop")}
                  disabled={disabled}
                  onClick={() => onChange(value.filter((_, k) => k !== i))}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {listError ? <p className="text-xs text-destructive">{listError}</p> : null}
      {disabled ? null : (
        <Button type="button" variant="outline" size="sm" disabled={value.length >= MOST_STOPS} onClick={() => onChange([...value, { ...BLANK_STOP }])}>
          <Plus className="size-3.5" aria-hidden />
          {t("menu.dose.stops.add", "Add a stop")}
        </Button>
      )}
    </div>
  );
}

/** A list of issues as `StopRows` reads them. */
const issueLookup = (issues: StopIssue[]) => ({
  errorOf: (index: number, field: "label" | "label_ar" | "amount") => issues.find((x) => x.index === index && x.field === field)?.message,
  listError: issues.find((x) => x.index === null)?.message,
});

interface OverrideProps {
  /** The group's rule: what the stops are checked against. */
  rule: GroupAmount;
  /** What this level shows now (its own list, else the next level's). */
  stops: DoseStop[];
  /** This level has its own list (the drink's or the branch's). */
  own: boolean;
  /** "From the organisation" / "This branch" / …, in words. */
  sourceLabel: string;
  /** What having its own list means here. */
  help: string;
  /** "Give this drink its own stops". */
  ownLabel: string;
  /** A sentence under the list (the branch's "N drinks keep their own stops"). */
  note?: string;
  /** Saves this level's whole list (`PUT …/stops`). */
  onSave: (stops: DoseStop[]) => Promise<unknown>;
  /** Back to the next level's (`DELETE …/stops`). */
  onReset: () => Promise<unknown>;
  /** The reset button's words, and what it leads to; "Reset to the organisation's" when left out. */
  resetLabel?: string;
  resetHelp?: string;
  readOnly?: boolean;
}

/**
 * A level's own named stops, over the one above it: a drink's over the
 * branch's and the organisation's, a branch's over the organisation's. Shows
 * where the dial's stops come from in words; "Give … its own stops" starts an
 * own list from what is shown, "Save stops" writes it whole, and "Reset to
 * the organisation's" deletes it. Saved on its own, like the per-size amounts.
 */
export function StopsOverride({ rule, stops, own, sourceLabel, help, ownLabel, note, onSave, onReset, resetLabel, resetHelp, readOnly }: OverrideProps) {
  const { t, i18n } = useTranslation();
  const resetHelpId = useId();
  const messages = useStopMessages();
  const places = amountPlaces(rule);
  const withUnit = amountWithUnit(rule);
  // Editing: the level's own list (or a new one started from what is shown).
  const [rows, setRows] = useState<StopDraft[] | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const editing = rows ?? (own ? stopsDraftOf(stops) : null);
  const dirty = rows !== null;
  const issues = editing ? stopIssues(rule, editing, messages, (n) => fmtAmount(n, places)) : [];

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      setRows(null);
      setTried(false);
      toast.success(t("common.savedChanges", "Changes saved"));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    setTried(true);
    if (!editing || issues.length > 0) return;
    void run(() => onSave(stopsBody(editing)));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium">{t("menu.dose.stops.title", "Named stops")}</p>
        <p className="text-xs text-muted-foreground" data-stops-source="">
          {sourceLabel}
        </p>
      </div>
      <p className="text-xs text-muted-foreground">{help}</p>
      {editing ? (
        <>
          <StopRows rule={rule} value={editing} onChange={setRows} disabled={readOnly || busy} {...(tried ? issueLookup(issues) : {})} />
          {readOnly ? null : (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" loading={busy} disabled={!dirty || busy} onClick={save}>
                {t("menu.dose.stops.save", "Save stops")}
              </Button>
              {dirty ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setRows(null);
                    setTried(false);
                  }}
                >
                  {t("common.cancel", "Cancel")}
                </Button>
              ) : null}
              {own ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  aria-describedby={resetHelp ? resetHelpId : undefined}
                  onClick={() => void run(onReset)}
                >
                  {resetLabel ?? t("menu.dose.stops.reset", "Reset to the organisation's")}
                </Button>
              ) : null}
            </div>
          )}
          {own && resetHelp && !readOnly ? (
            <p id={resetHelpId} className="text-xs text-muted-foreground">
              {resetHelp}
            </p>
          ) : null}
        </>
      ) : (
        <>
          {stops.length > 0 ? (
            <p className={cn("text-sm tabular")} dir="auto">
              {stopsLine(stops, i18n.language, withUnit)}
            </p>
          ) : null}
          {readOnly ? null : (
            <Button type="button" variant="outline" size="sm" onClick={() => setRows(stopsDraftOf(stops))}>
              {ownLabel}
            </Button>
          )}
        </>
      )}
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
