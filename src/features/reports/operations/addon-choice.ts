// The add-on report by CHOICE (Release C.1, C9). The server tags an add-on row
// with the choice (modifier group) it was sold under and, for a dose, the total
// amount dialled. These helpers are the pure half: the grouping key and label,
// the amount text, and the export columns, tested without a DOM.
import type { TFunction } from "i18next";

import type { AddonSalesRow } from "@/data/api/generated/models";
import type { ExcelColumn } from "@/lib/excel";
import { fmtNumber } from "@/lib/format";
import { tName } from "@/features/analytics/lib";
import { humanizeType } from "./ranked-table-util";

/** The fields C9 adds to AddonSalesRow; all optional (older servers omit them). */
export interface AddonChoiceFields {
  group_id?: string | null;
  group_name?: string | null;
  group_name_translations?: Record<string, string> | null;
  dose_ticks?: number | null;
  dose_decimals?: number | null;
  dose_unit?: string | null;
  dose_unit_ar?: string | null;
}
export type AddonRow = AddonSalesRow & AddonChoiceFields;

/** A row's grouping key: its choice, else its type (a name-only row). */
export const choiceKey = (r: AddonRow): string => (r.group_id ? `g:${r.group_id}` : `t:${r.addon_type}`);

/** The stable row id: one row per (option, choice, recorded name). */
export const addonRowId = (r: AddonRow): string => `${r.addon_item_id}|${r.group_id ?? ""}|${r.addon_name}`;

/** The type's words ("Milk"), translated when the menu knows the type. */
export const typeLabel = (t: TFunction, type: string): string =>
  t(`menu.addonTypes.${type}`, { defaultValue: humanizeType(type) }) as string;

/** The choice's name, else the type's label. */
export function choiceLabel(r: AddonRow, t: TFunction, lang: string): string {
  if (r.group_id && r.group_name) return tName(r.group_name, r.group_name_translations ?? undefined, lang);
  return typeLabel(t, r.addon_type);
}

/** Group key to label, for the filter's options. */
export function choiceLabels(rows: readonly AddonRow[], t: TFunction, lang: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of rows) {
    const k = choiceKey(r);
    if (!m.has(k)) m.set(k, choiceLabel(r, t, lang));
  }
  return m;
}

/** The amount a dose row used, as a plain number (ticks / 10^decimals); null for any other row. */
export function doseAmount(r: AddonRow): number | null {
  if (r.dose_ticks === null || r.dose_ticks === undefined) return null;
  return r.dose_ticks / 10 ** Math.max(0, r.dose_decimals ?? 0);
}

/** "1,240.5 g": the locale number and the unit (Arabic unit on Arabic); empty for a non-dose row. */
export function doseText(r: AddonRow, lang: string): string {
  const amount = doseAmount(r);
  if (amount === null) return "";
  const decimals = Math.max(0, r.dose_decimals ?? 0);
  const num = fmtNumber(amount, { minimumFractionDigits: 0, maximumFractionDigits: decimals });
  const unit = (lang.startsWith("ar") && r.dose_unit_ar ? r.dose_unit_ar : r.dose_unit) ?? "";
  return unit ? `${num} ${unit}` : num;
}

/** The add-on sheet's columns: name, choice, amount used, sold, revenue. */
export function addonExportColumns(t: TFunction, lang: string): ExcelColumn<AddonRow>[] {
  return [
    { header: t("common.name", "Name"), accessor: (a) => tName(a.addon_name, a.addon_name_translations, lang), type: "text", width: 32 },
    { header: t("reports.choices.choice", "Choice"), accessor: (a) => choiceLabel(a, t, lang), type: "text", width: 24 },
    { header: t("reports.choices.amount", "Amount used"), accessor: (a) => doseText(a, lang), type: "text", width: 18 },
    { header: t("analytics.sold", "sold"), accessor: (a) => a.quantity_sold, type: "number", width: 14, total: true },
    { header: t("dashboard.revenue", "Revenue"), accessor: (a) => a.revenue, type: "money", width: 16, total: true },
  ];
}
