import { afterEach, beforeAll, describe, expect, it } from "vitest";

import i18n from "@/i18n";
import {
  addonExportColumns, addonRowId, choiceKey, choiceLabel, choiceLabels, doseAmount, doseText, type AddonRow,
} from "./addon-choice";

const row = (over: Partial<AddonRow>): AddonRow => ({
  addon_item_id: "o1",
  addon_name: "Coffee",
  addon_name_translations: { ar: "بن" },
  addon_type: "milk",
  quantity_sold: 3,
  revenue: 900,
  ...over,
}) as AddonRow;

const DOSE = row({
  group_id: "g1",
  group_name: "Coffee dose",
  group_name_translations: { ar: "جرعة البن" },
  dose_ticks: 12405,
  dose_decimals: 1,
  dose_unit: "g",
  dose_unit_ar: "جم",
});
const PLAIN = row({ addon_item_id: "o2", addon_name: "Oat Milk" });

beforeAll(async () => {
  await i18n.changeLanguage("en");
});
afterEach(async () => {
  await i18n.changeLanguage("en");
});

describe("add-on rows by choice", () => {
  it("groups by the choice, and falls back to the type when there is none", () => {
    expect(choiceKey(DOSE)).toBe("g:g1");
    expect(choiceKey(PLAIN)).toBe("t:milk");
    expect(choiceKey(row({ group_id: "g1" }))).toBe(choiceKey(DOSE));
  });

  it("labels a row by its choice name (Arabic on Arabic) else its type", () => {
    const t = i18n.t.bind(i18n);
    expect(choiceLabel(DOSE, t, "en")).toBe("Coffee dose");
    expect(choiceLabel(DOSE, t, "ar")).toBe("جرعة البن");
    expect(choiceLabel(PLAIN, t, "en")).toBe("Milk");
    const labels = choiceLabels([DOSE, PLAIN, row({ group_id: "g1", group_name: "Coffee dose" })], t, "en");
    expect([...labels.entries()]).toEqual([["g:g1", "Coffee dose"], ["t:milk", "Milk"]]);
  });

  it("gives every (option, choice, name) its own row id", () => {
    expect(addonRowId(DOSE)).not.toBe(addonRowId(PLAIN));
    expect(addonRowId(DOSE)).toBe("o1|g1|Coffee");
  });

  it("shows the dose amount with its unit, in English and Arabic", async () => {
    expect(doseAmount(DOSE)).toBeCloseTo(1240.5);
    expect(doseText(DOSE, "en")).toBe("1,240.5 g");
    await i18n.changeLanguage("ar");
    expect(doseText(DOSE, "ar")).toMatch(/^1[,٬]240[.٫]5 جم$/);
    expect(doseText({ ...DOSE, dose_unit_ar: null }, "ar")).toMatch(/ g$/);
  });

  it("shows nothing for a row that is not a dose", () => {
    expect(doseAmount(PLAIN)).toBeNull();
    expect(doseText(PLAIN, "en")).toBe("");
  });

  it("exports the Choice and Amount columns (empty amount for a non-dose row)", () => {
    const t = i18n.t.bind(i18n);
    const cols = addonExportColumns(t, "en");
    expect(cols.map((c) => c.header)).toEqual(["Name", "Choice", "Amount used", "sold", "Revenue"]);
    const [name, choice, amount] = cols;
    expect(name.accessor(DOSE)).toBe("Coffee");
    expect(choice.accessor(DOSE)).toBe("Coffee dose");
    expect(choice.accessor(PLAIN)).toBe("Milk");
    expect(amount.accessor(DOSE)).toBe("1,240.5 g");
    expect(amount.accessor(PLAIN)).toBe("");
  });
});
