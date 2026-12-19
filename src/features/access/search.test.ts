import { describe, expect, it } from "vitest";

import { CAPABILITIES } from "@/generated/capabilities";

import { capabilityMatches, foldText, matchesWords, queryWords } from "./search";

const meta = (key: string) => CAPABILITIES.find((c) => c.key === key)!;
const group = { en: "Customers and loyalty", ar: "العملاء والولاء" };

describe("foldText", () => {
  it("strips tashkeel and tatweel", () => {
    expect(foldText("مُحَمَّد")).toBe(foldText("محمد"));
    expect(foldText("عـــميل")).toBe("عميل");
  });
  it("folds alef forms, ta marbuta and alef maqsura", () => {
    expect(foldText("أإآ")).toBe("ااا");
    expect(foldText("صلاحية")).toBe("صلاحيه");
    expect(foldText("مستشفى")).toBe("مستشفي");
  });
  it("turns Arabic-Indic digits into Latin and lowercases", () => {
    expect(foldText("١٢٣٤٥٦٧٨٩٠ ABC")).toBe("1234567890 abc");
  });
});

describe("queryWords / matchesWords", () => {
  it("splits on whitespace and drops empties", () => {
    expect(queryWords("  Edit   customers ")).toEqual(["edit", "customers"]);
    expect(queryWords("   ")).toEqual([]);
  });
  it("needs every word, in any order", () => {
    expect(matchesWords(["Edit customers"], "customers edit")).toBe(true);
    expect(matchesWords(["Edit customers"], "edit refunds")).toBe(false);
  });
  it("matches everything for an empty query", () => {
    expect(matchesWords(["x"], "")).toBe(true);
  });
});

describe("capabilityMatches", () => {
  const edit = meta("customers.edit");
  it("matches English and Arabic labels, case-insensitively", () => {
    expect(capabilityMatches(edit, group, "EDIT CUSTOMERS")).toBe(true);
    expect(capabilityMatches(edit, group, "تعديل العملاء")).toBe(true);
  });
  it("matches Arabic regardless of hamza / ta marbuta / tashkeel", () => {
    expect(capabilityMatches(meta("refunds.create"), undefined, "إسترداد")).toBe(true);
    expect(capabilityMatches(edit, { en: "g", ar: "الْوَلَاءُ" }, "الولاء")).toBe(true);
    expect(capabilityMatches(edit, { en: "g", ar: "ولاءة" }, "ولاءه")).toBe(true);
  });
  it("matches by group name in both languages", () => {
    expect(capabilityMatches(edit, group, "loyalty")).toBe(true);
    expect(capabilityMatches(edit, group, "الولاء")).toBe(true);
  });
  it("matches by capability key", () => {
    expect(capabilityMatches(edit, undefined, "customers.edit")).toBe(true);
    expect(capabilityMatches(edit, undefined, "CUSTOMERS.ED")).toBe(true);
  });
  it("matches hints", () => {
    const m = { ...edit, hintEn: "Change a phone number", hintAr: "غيّر رقم الهاتف" };
    expect(capabilityMatches(m, undefined, "phone")).toBe(true);
    expect(capabilityMatches(m, undefined, "الهاتف")).toBe(true);
  });
  it("needs all words to match somewhere in the one permission", () => {
    expect(capabilityMatches(edit, group, "edit loyalty")).toBe(true);
    expect(capabilityMatches(edit, group, "edit refund")).toBe(false);
  });
});
