import { useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Info, Sparkles } from "lucide-react";

import { useListDosePresets } from "@/data/api/generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SegmentedControl } from "@/components/app/segmented-control";
import { useConfirm } from "@/components/app/confirm-dialog";
import { NumberField } from "@/components/inputs";
import { warnTextClass } from "@/components/inputs/shell";

import { DOSE_OFF, MAX_DOSE, MAX_UNIT_CHARS, doseDraftOf, doseOptionState, knowsNamedStops, type DoseMessages, type DoseRule } from "./dose";
import { StopRows } from "./dose-stops-editor";
import { STOP_MESSAGES, type StopDraft, type StopMessages } from "./dose-stops";
import type { GroupFormInput, GroupFormValues } from "./group-model";

/** The dose rule's validation words, translated (the group editor's schema takes them). */
export const doseMessages = (t: (key: string, fallback: string) => string, stops: StopMessages = STOP_MESSAGES): DoseMessages => ({
  stops,
  required: t("menu.dose.errors.required", "Enter a number."),
  whole: t("menu.dose.errors.whole", "Whole numbers only. Choose one decimal above to allow 0.5."),
  oneDecimal: t("menu.dose.errors.oneDecimal", "One decimal place at most."),
  minAtLeastZero: t("menu.dose.errors.minAtLeastZero", "Must be 0 or more."),
  maxAtLeastMin: t("menu.dose.errors.maxAtLeastMin", "Must be at least the least amount."),
  maxTooLarge: t("menu.dose.errors.maxTooLarge", "Must be 100,000 or less."),
  stepAboveZero: t("menu.dose.errors.stepAboveZero", "Must be above 0."),
  defaultInRange: t("menu.dose.errors.defaultInRange", "Must be inside the range."),
  unitTooLong: t("menu.dose.errors.unitTooLong", "12 characters at most."),
  swaps: t("menu.dose.swapsReason", "A group that swaps an ingredient cannot be sold as an amount."),
});

const NUMBERS = ["min", "max", "step", "default"] as const;

/**
 * What the server offers the dose editor. `named`: it knows named stops, the
 * optional dose and the unit's Arabic word (`knowsNamedStops`): the stored
 * rule says so, else `GET /dose-presets` does (asked once the dose is on). A
 * dashboard released before its backend offers none of them: an older server
 * would drop them and answer 200, and the manager would be told they were
 * saved. `sugar`: the built-in sugar levels (one copy, the server's), when
 * it has them. The presets are not asked of a rule an older server stored,
 * and whether they are asked never hangs on their answer.
 */
export function useDoseServer(stored: DoseRule | null | undefined, on: boolean): { named: boolean; sugar?: DoseRule } {
  const presetsQ = useListDosePresets({ query: { enabled: on && (!stored || stored.stops !== undefined), staleTime: Infinity } });
  const named = knowsNamedStops(stored, presetsQ);
  return { named, sugar: named ? presetsQ.data?.find((p) => p.key === "sugar")?.rule : undefined };
}

const TSP_UNITS = new Set(["tsp", "teaspoon", "معلقة", "ملعقة"]);
/** A teaspoon unit word, in either language. */
export const isTeaspoonUnit = (unit: string | null | undefined): boolean => TSP_UNITS.has((unit ?? "").trim().toLowerCase());

interface Props {
  /** The group's name, for the question asked before a stored dose is switched off. */
  groupName: string;
  /** The group is a dose on the server: switching it off deletes its items' per-size amounts. */
  stored: boolean;
  /** The server knows named stops, the optional dose and the Arabic unit (`useDoseServer`); without, none is offered. */
  named: boolean;
  /** The built-in sugar levels, from the server; no button without them. */
  sugar?: DoseRule;
}

/**
 * "Sold as an amount": the group's one option is sold in an amount the teller
 * dials (a coffee dose in grams) instead of being ticked. The fields are the
 * rule the till dials inside; what ONE unit deducts is the option's own recipe,
 * edited below with every other option's.
 *
 * Part of the group editor's one form: nothing is sent until its Save, which
 * writes the rule (`PUT …/amount`) or removes it (`DELETE …/amount`).
 */
export function DoseSection({ groupName, stored, named, sugar }: Props) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { control, setValue, getValues, formState } = useFormContext<GroupFormInput, unknown, GroupFormValues>();
  const watched = useWatch({ control, name: "amount" }) ?? DOSE_OFF;
  const amount = { ...watched, optional: watched.optional ?? false, stops: watched.stops ?? [] };
  const effect = useWatch({ control, name: "effect" });
  const stopErrors = formState.errors.amount?.stops as
    | ({ [K in keyof StopDraft]?: { message?: string } } | undefined)[]
    | { message?: string; root?: { message?: string } }
    | undefined;
  const options = useWatch({ control, name: "options" }) ?? [];
  const swaps = effect === "swaps";

  const labels: Record<(typeof NUMBERS)[number], string> = {
    min: t("menu.dose.min", "Least"),
    max: t("menu.dose.max", "Most"),
    step: t("menu.dose.step", "Step"),
    default: t("menu.dose.default", "Starts at"),
  };

  const toggle = async (on: boolean) => {
    if (on) {
      // A dose deducts its option's recipe times the amount: the group adds ingredients.
      setValue("effect", "adds", { shouldDirty: true });
    } else if (stored) {
      const ok = await confirm({
        title: t("menu.dose.offTitle", { name: groupName, defaultValue: "Stop selling {{name}} as an amount?" }),
        description: t(
          "menu.dose.offDesc",
          "The starting amounts set for each size on its items are removed when you save. The group goes back to an ordinary list of choices.",
        ),
        confirmLabel: t("menu.dose.offConfirm", "Switch off"),
        destructive: true,
      });
      if (!ok) return;
    }
    setValue("amount", { ...(getValues("amount") ?? DOSE_OFF), on }, { shouldDirty: true, shouldValidate: formState.isSubmitted });
  };

  const live = options.filter((o) => o.is_active);
  const optionState = doseOptionState(options);
  const validate = { shouldDirty: true, shouldValidate: formState.isSubmitted };

  // The preset FILLS the form (the rule, optional, the stops); nothing is written until Save.
  const usePreset = () => {
    if (!sugar) return;
    setValue("amount", { ...doseDraftOf(sugar), on: true }, validate);
  };
  // An optional dose that does not start at 0: an older till rings the start when the dial is untouched.
  const startNotZero = amount.optional && typeof amount.default === "number" && Number.isFinite(amount.default) && amount.default !== 0;

  return (
    <fieldset className="space-y-3 rounded-md border px-3 py-2.5">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Switch checked={amount.on} disabled={swaps && !amount.on} onCheckedChange={(on) => void toggle(on)} />
        {t("menu.dose.switch", "Sold as an amount")}
      </label>
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {swaps
          ? t("menu.dose.swapsReason", "A group that swaps an ingredient cannot be sold as an amount.")
          : t("menu.dose.help", "The till shows a dial instead of a list, and each unit deducts this group's option recipe once.")}
      </p>

      {amount.on ? (
        <>
          {/* The built-in starting points (the Egyptian sugar levels): one copy, the server's. */}
          {/* Only on a new dose, or one already in teaspoons: sugar levels mean nothing for grams. */}
          {sugar && (!stored || isTeaspoonUnit(amount.unit)) ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Button type="button" variant="outline" size="sm" onClick={usePreset}>
                <Sparkles className="size-3.5" aria-hidden />
                {t("menu.dose.preset.sugar", "Use the standard sugar levels")}
              </Button>
              <p className="min-w-48 flex-1 text-xs text-muted-foreground">
                {t(
                  "menu.dose.preset.sugarHelp",
                  "Fills the dial with 0 to 4 tsp in halves, optional, with Sada, Ala el-riha, Mazboot and Ziyada. Nothing changes until you save.",
                )}
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground" id="dose-decimals-label">
              {t("menu.dose.decimals", "Decimals")}
            </span>
            <SegmentedControl
              aria-label={t("menu.dose.decimals", "Decimals")}
              value={amount.decimals === 1 ? "1" : "0"}
              onChange={(v) => setValue("amount.decimals", v === "1" ? 1 : 0, { shouldDirty: true, shouldValidate: formState.isSubmitted })}
              options={[
                { value: "0", label: t("menu.dose.whole", "Whole numbers") },
                { value: "1", label: t("menu.dose.oneDecimal", "One decimal") },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {NUMBERS.map((name) => (
              <FormField
                key={name}
                control={control}
                name={`amount.${name}`}
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">{labels[name]}</FormLabel>
                    <FormControl>
                      {/* One place is always typeable: a 0.5 in a whole-number dose is refused in words, never rounded away. */}
                      <NumberField
                        aria-label={labels[name]}
                        value={field.value ?? null}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        min={0}
                        max={MAX_DOSE}
                        step={amount.decimals === 1 ? 0.1 : 1}
                        decimals={1}
                        minDecimals={amount.decimals}
                        allowEmpty
                        invalid={!!fieldState.error}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
          </div>

          {/* The unit word, and its Arabic word: Arabic receipts and the Arabic menu read "1 معلقة", else the unit.
              The Arabic word, the optional switch and the stops only where the server keeps them (`named`). */}
          <div className="flex flex-wrap items-start gap-3">
            <FormField
              control={control}
              name="amount.unit"
              render={({ field }) => (
                <FormItem className="w-36">
                  <FormLabel className="text-xs text-muted-foreground">{t("menu.dose.unit", "Unit")}</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} maxLength={MAX_UNIT_CHARS} placeholder={t("menu.dose.unitPh", "g")} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {named ? (
              <FormField
                control={control}
                name="amount.unit_ar"
                render={({ field }) => (
                  <FormItem className="min-w-48 flex-1">
                    <FormLabel className="text-xs text-muted-foreground">{t("menu.dose.unitAr", "Unit in Arabic")}</FormLabel>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <FormControl>
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          dir="rtl"
                          lang="ar"
                          className="w-36"
                          maxLength={MAX_UNIT_CHARS}
                          placeholder={t("menu.dose.unitArPh", "معلقة")}
                        />
                      </FormControl>
                      <FormDescription className="min-w-40 flex-1 text-xs">
                        {t("menu.dose.unitArHelp", "Arabic receipts and the Arabic menu read this word. Leave it empty to use the unit above.")}
                      </FormDescription>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}
          </div>

          {named ? (
            <>
              <div className="space-y-1">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={amount.optional} onCheckedChange={(on) => setValue("amount.optional", on, validate)} />
                  {t("menu.dose.optional", "Optional")}
                </label>
                <p className="text-xs text-muted-foreground">{t("menu.dose.optionalHelp", "Untouched means none: no line on the order.")}</p>
                {startNotZero ? (
                  <p className={warnTextClass}>
                    {t("menu.dose.optionalStartZero", "Start an optional dose at 0: older tills ring the starting amount when the dial is untouched.")}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2 border-t pt-3">
                <p className="text-sm font-medium">{t("menu.dose.stops.title", "Named stops")}</p>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "menu.dose.stops.help",
                    "Names for amounts on the dial. The till shows them as buttons that jump the dial; any amount in range can still be dialled.",
                  )}
                </p>
                <StopRows
                  rule={{ min: amount.min ?? 0, max: amount.max ?? MAX_DOSE, step: amount.step ?? 1, decimals: amount.decimals, unit: amount.unit }}
                  value={amount.stops}
                  onChange={(next) => setValue("amount.stops", next, validate)}
                  errorOf={(i, field) => (Array.isArray(stopErrors) ? stopErrors[i]?.[field]?.message : undefined)}
                  listError={Array.isArray(stopErrors) ? undefined : (stopErrors?.message ?? stopErrors?.root?.message)}
                />
              </div>
            </>
          ) : null}

          {optionState === "none" ? (
            <p className={warnTextClass}>
              {t("menu.dose.noOption", "Add the one option this dose sells, and give it a recipe for one unit.")}
            </p>
          ) : optionState === "many" ? (
            <p className={warnTextClass}>
              {t("menu.dose.manyOptions", {
                name: live[0]?.name ?? "",
                defaultValue: "Only the first active option, {{name}}, is sold as the dose.",
              })}
            </p>
          ) : null}
        </>
      ) : null}
    </fieldset>
  );
}
