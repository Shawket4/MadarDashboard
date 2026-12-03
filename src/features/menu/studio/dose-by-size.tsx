import { useEffect, useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { NumberField } from "@/components/inputs";
import { warnTextClass } from "@/components/inputs/shell";
import { getGetMenuItemDosesQueryKey, putMenuItemDose } from "@/data/api/generated/api";
import type { ItemDose } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { cn } from "@/lib/utils";

import { amountPlaces, bySizeBody, fmtAmount, makeBySizeSchema, type DoseRule, type SizeAmount } from "../groups/dose";
import { ONE_SIZE } from "../util";

interface Props {
  itemId: string;
  dose: ItemDose;
  /** The item's saved, active size labels, in menu order. */
  sizes: string[];
  readOnly: boolean;
}

interface Values {
  sizes: SizeAmount[];
}

/** The studio's "Sizes, price & recipe" section: where the drink's own recipe is edited. */
const RECIPE_SECTION_ID = "studio-section-sizes";

/**
 * Where a dose starts for each size of this item (Small 14 g, Large 18 g), and
 * the most that size may be dialled to (a single up to 15 g, a double up to
 * 30 g); a size left empty starts at the group's default and goes up to the
 * group's max. It saves on its own, like the
 * base and the recipe link above it: the server keeps these amounts apart from
 * the attachment, so the Studio's Save of the attached groups never touches them.
 */
export function DoseBySize({ itemId, dose, sizes, readOnly }: Props) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const rule: DoseRule = dose.rule;
  const places = amountPlaces(rule);
  const min = rule.min ?? 0;
  const unit = rule.unit?.trim() || "";
  const withUnit = (n: number) => (unit ? `${fmtAmount(n, places)} ${unit}` : fmtAmount(n, places));

  const schema = useMemo(
    () =>
      makeBySizeSchema(rule, {
        required: t("menu.dose.errors.required", "Enter a number."),
        whole: t("menu.dose.bySize.wholeOnly", "Whole numbers only."),
        oneDecimal: t("menu.dose.errors.oneDecimal", "One decimal place at most."),
        range: t("menu.dose.bySize.range", {
          min: fmtAmount(min, places),
          max: fmtAmount(rule.max, places),
          defaultValue: "Must be between {{min}} and {{max}}.",
        }),
        startAboveMost: t("menu.dose.bySize.startAboveMost", "Starts above the most this size may be."),
      }),
    // The rule by value: a refetch hands back a new object that says the same thing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, min, rule.max, places],
  );

  const stored = useMemo<Values>(
    // A server older than the per-size most sends none: every size goes up to the group's max.
    () => ({ sizes: sizes.map((label) => ({ label, amount: dose.by_size[label] ?? null, most: dose.max_by_size?.[label] ?? null })) }),
    [sizes, dose.by_size, dose.max_by_size],
  );
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: stored });
  const rows = useFieldArray({ control: form.control, name: "sizes" });
  // The server's amounts or the item's sizes changed (a save, a new size): take them, keeping what is being typed.
  const storedSig = JSON.stringify(stored);
  useEffect(() => {
    form.reset(JSON.parse(storedSig) as Values, { keepDirtyValues: true });
  }, [storedSig, form]);

  const submit = async (v: Values) => {
    try {
      const fresh = await putMenuItemDose(itemId, dose.group_id, bySizeBody(v.sizes));
      // The answer is the item's doses again: no second read.
      qc.setQueryData(getGetMenuItemDosesQueryKey(itemId), fresh);
      form.reset(v);
      toast.success(t("common.savedChanges", "Changes saved"));
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const title = t("menu.dose.bySize.title", { name: dose.group_name, defaultValue: "{{name}}: starting amount per size" });
  const warnBox = cn(warnTextClass, "flex items-start gap-2 rounded-lg bg-warning/14 px-3 py-2");

  return (
    <Form {...form}>
      <form
        role="group"
        aria-label={title}
        noValidate
        onSubmit={(e) => {
          // The Studio has no form of its own, but never let this one's submit travel.
          e.stopPropagation();
          void form.handleSubmit(submit)(e);
        }}
        className="mt-3 space-y-3 border-t pt-3"
      >
        <div className="space-y-0.5">
          <p className="text-sm font-medium">{t("menu.dose.bySize.headingBoth", "Starting amount and most per size")}</p>
          <p className="text-xs text-muted-foreground">
            {t("menu.dose.bySize.hint", { default: withUnit(rule.default), defaultValue: "A size left empty starts at {{default}}." })}{" "}
            {t("menu.dose.bySize.hintMost", { max: withUnit(rule.max), defaultValue: "A size with no most of its own goes up to {{max}}." })}
          </p>
        </div>

        {dose.option_id ? null : (
          <p className={warnBox}>
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {t(
              "menu.dose.bySize.noOption",
              "This dose has no option to sell yet, so nothing is deducted. Add the one option this dose sells, and give it a recipe for one unit.",
            )}
          </p>
        )}

        {dose.doubles_up ? (
          <div role="alert" className={cn(warnBox, "flex-wrap")}>
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span className="min-w-48 flex-1">
              {t(
                "menu.dose.bySize.doublesUp",
                "This drink's own recipe also contains what this dose deducts, so it would be deducted twice. Take it out of the recipe.",
              )}
            </span>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs text-inherit underline"
              onClick={() => document.getElementById(RECIPE_SECTION_ID)?.scrollIntoView({ block: "start" })}
            >
              {t("menu.dose.bySize.goToRecipe", "Go to the recipe")}
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          {rows.fields.map((row, i) => {
            const oneSize = row.label === ONE_SIZE;
            const starts = t("menu.dose.bySize.oneSize", "Starts at");
            const upTo = t("menu.dose.bySize.most", "Up to");
            // Each size's two numbers sit together under its name: where it starts, and the most it may be.
            const cells = [
              {
                name: `sizes.${i}.amount` as const,
                visible: starts,
                label: oneSize ? starts : t("menu.dose.bySize.sizeAmount", { size: row.label, defaultValue: "{{size}} starts at" }),
                empty: rule.default,
              },
              {
                name: `sizes.${i}.most` as const,
                visible: upTo,
                label: oneSize ? upTo : t("menu.dose.bySize.sizeMost", { size: row.label, defaultValue: "{{size}} goes up to" }),
                empty: rule.max,
              },
            ];
            return (
              <div key={row.id} role="group" aria-label={oneSize ? undefined : row.label} className="space-y-1.5">
                {oneSize ? null : <p className="text-xs font-medium">{row.label}</p>}
                <div className="flex items-start gap-2">
                  {cells.map((cell) => (
                    <FormField
                      key={cell.name}
                      control={form.control}
                      name={cell.name}
                      render={({ field, fieldState }) => (
                        <FormItem className="w-28">
                          <FormLabel className="text-xs text-muted-foreground">{cell.visible}</FormLabel>
                          <FormControl>
                            {/* One place is always typeable: 17.5 in a whole-number dose is refused in words, never rounded away. */}
                            <NumberField
                              aria-label={cell.label}
                              value={field.value ?? null}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              min={min}
                              max={rule.max}
                              step={rule.step ?? 1}
                              decimals={1}
                              minDecimals={places}
                              allowEmpty
                              emptyLabel={fmtAmount(cell.empty, places)}
                              suffix={unit || undefined}
                              unitWord={unit || undefined}
                              disabled={readOnly}
                              invalid={!!fieldState.error}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {readOnly ? null : (
          <Button type="submit" variant="outline" size="sm" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>
            {t("menu.dose.bySize.save", "Save amounts")}
          </Button>
        )}
      </form>
    </Form>
  );
}
