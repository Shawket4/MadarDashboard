import { describe, expect, it } from "vitest";
import { en } from "@/i18n/en";
import { ar } from "@/i18n/ar";
import * as rewards from "@/i18n/pages/rewards";
import { t, pageMeta, pageLabel, pageCopy, featureGroups, FEATURE_AREAS } from "@/i18n";
import { parity, emptyStrings, leaves } from "@/lib/i18n-check";
import { bareZeros } from "@/lib/text";
import { allPrices } from "@/lib/pricing";
import { REWARDS_PRICES } from "@/lib/rewards";
import { PAGES, LANGS, langsOf } from "@/lib/pages";

const sets = [["site copy", en, ar], ["Rewards page", rewards.en, rewards.ar]] as const;

describe("the copy", () => {
  it.each(sets)("%s: Arabic has every line English has, and no more", (_, a, b) => {
    expect(parity(a, b)).toEqual({ missing: [], extra: [] });
  });
  it.each(sets)("%s: no line is empty or left as a TODO", (_, a, b) => {
    for (const copy of [a, b]) {
      expect(emptyStrings(copy).filter((p) => !p.endsWith(".tag"))).toEqual([]);
      expect(leaves(copy).filter(([, v]) => /\bTODO\b/.test(v))).toEqual([]);
    }
  });
  it("Arabic prose never writes a bare 0 (Plex Sans Arabic draws it like ٥): it says صفر or ولا", () => {
    // The two price slots are figures, set in Plex Mono by the page (kit/Figures.astro).
    const figures = new Set(["pricing.freePlan.price", "freePage.compare.freePrice"]);
    const found = [...leaves(ar), ...leaves(rewards.ar)].filter(([path, v]) => !figures.has(path) && bareZeros(v).length > 0);
    expect(found).toEqual([]);
  });
  it("every price the copy states is on a price list (lib/pricing.ts, lib/rewards.ts)", () => {
    const known = new Set([...allPrices(), ...Object.values(REWARDS_PRICES)]);
    for (const copy of [en, ar, rewards.en, rewards.ar]) {
      for (const [path, v] of leaves(copy)) {
        if (path.startsWith("meta.contact") || path.startsWith("foodics.stage")) continue; // a phone number, the scene's sample code
        for (const figure of v.match(/\d{1,3}(?:,\d{3})+/g) ?? []) expect(known, `${path}: ${figure}`).toContain(Number(figure.replace(/,/g, "")));
      }
    }
  });
  it("the two plans keep their order: Essential, then Advanced", () => {
    expect(en.pricing.plans.map((p) => p.key)).toEqual(["essential", "advanced"]);
    expect(ar.pricing.plans.map((p) => p.key)).toEqual(["essential", "advanced"]);
  });
  it("a title and a description for every page, in each of its languages", () => {
    for (const page of PAGES) {
      for (const lang of langsOf(page.key)) {
        const meta = pageMeta(lang, page.key);
        expect(meta.title.length, `${lang}/${page.key} title`).toBeGreaterThan(10);
        expect(meta.title.length, `${lang}/${page.key} title`).toBeLessThanOrEqual(70);
        expect(meta.description.length, `${lang}/${page.key} description`).toBeGreaterThan(50);
        expect(meta.description.length, `${lang}/${page.key} description`).toBeLessThanOrEqual(160);
        expect(pageLabel(lang, page.key).length).toBeGreaterThan(0);
      }
    }
    expect(pageMeta("en", "notFound").title).toContain("not found");
  });
  it("gives a data page its copy, and says which is missing", () => {
    expect(pageCopy("en", "rewards").label).toBe("Rewards by Madar");
    expect(() => pageCopy("en", "pricing")).toThrow(/no English copy/);
  });
  it("groups the feature areas by the part of the day they serve, each area once", () => {
    for (const lang of LANGS) {
      const groups = featureGroups(lang);
      expect(groups.map((g) => g.items.length)).toEqual([2, 4, 3, 2]);
      expect(groups.flatMap((g) => g.items.map((i) => i.id))).toEqual([...FEATURE_AREAS]);
      for (const g of groups) for (const i of g.items) expect(i.label).toBe(t(lang).areas[i.id].kicker);
    }
  });
});
