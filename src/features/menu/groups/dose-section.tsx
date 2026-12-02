import { useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SegmentedControl } from "@/components/app/segmented-control";
import { useConfirm } from "@/components/app/confirm-dialog";
import { NumberField } from "@/components/inputs";
import { warnTextClass } from "@/components/inputs/shell";

import { DOSE_OFF, MAX_DOSE, MAX_UNIT_CHARS, doseOptionState, type DoseDraft, type DoseMessages } from "./dose";
import type { GroupFormInput, GroupFormValues } from "./group-model";

/** The dose rule's validation words, translated (the group editor's schema takes them). */
export const doseMessages = (t: (key: string, fallback: string) => string): DoseMessages => ({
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

interface Props {
  /** The group's name, for the question asked before a stored dose is switched off. */
  groupName: string;
  /** The group is a dose on the server: switching it off deletes its items' per-size amounts. */
  stored: boolean;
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
export function DoseSection({ groupName, stored }: Props) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { control, setValue, getValues, formState } = useFormContext<GroupFormInput, unknown, GroupFormValues>();
  const amount: DoseDraft = useWatch({ control, name: "amount" }) ?? DOSE_OFF;
  const effect = useWatch({ control, name: "effect" });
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

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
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
            <FormField
              control={control}
              name="amount.unit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs text-muted-foreground">{t("menu.dose.unit", "Unit")}</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} maxLength={MAX_UNIT_CHARS} placeholder={t("menu.dose.unitPh", "g")} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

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
