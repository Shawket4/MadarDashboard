/**
 * An ingredient's cost per unit is kept in piastres WITH its fraction
 * (MadarRust numeric(20,6), costing/service.rs: "we must NOT round to whole
 * piastres"). The dashboard rounded every typed cost to whole piastres, so
 * salt at 0.40 piastres/g saved as 0 and milk at 4.568 piastres/ml as 5
 * (sweep WEB-17). These convert what is typed exactly, by moving the decimal
 * point, never by a float multiply.
 */
import { describe, expect, it } from "vitest";

import { costPiastresToEgpText, egpTextToCostPiastres } from "./format";

describe("egpTextToCostPiastres", () => {
  it("keeps the fraction of a piastre", () => {
    expect(egpTextToCostPiastres("0.0040")).toBe(0.4);
    expect(egpTextToCostPiastres("0.04568")).toBe(4.568);
    expect(egpTextToCostPiastres("19.99")).toBe(1999);
    expect(egpTextToCostPiastres("12")).toBe(1200);
    expect(egpTextToCostPiastres(".5")).toBe(50);
  });

  it("stops at the server's six decimals of a piastre", () => {
    expect(egpTextToCostPiastres("0.0000000123")).toBe(0.000001);
  });

  it("refuses what is not a non-negative number", () => {
    for (const bad of ["", " ", "-1", "abc", "1.2.3", "."]) expect(egpTextToCostPiastres(bad), bad).toBeNull();
  });
});

describe("costPiastresToEgpText", () => {
  it("shows the stored cost exactly, and round-trips", () => {
    expect(costPiastresToEgpText(4.568)).toBe("0.04568");
    expect(costPiastresToEgpText(0.4)).toBe("0.004");
    expect(costPiastresToEgpText(1999)).toBe("19.99");
    expect(costPiastresToEgpText(1200)).toBe("12");
    expect(costPiastresToEgpText(0)).toBe("0");
    for (const p of [4.568, 0.4, 0.000001, 123456.789]) expect(egpTextToCostPiastres(costPiastresToEgpText(p))).toBe(p);
  });
});

/**
 * The class: every page that writes an ingredient's cost per unit converts it
 * with `egpTextToCostPiastres`, never `egpToPiastres` (whole piastres).
 */
describe("every cost-per-unit writer keeps the fraction", () => {
  it("files that send cost_per_unit to the catalog use egpTextToCostPiastres, not egpToPiastres", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join, relative } = await import("node:path");
    const root = join(__dirname, "../..");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (/(^|\/)(generated|mock|wasm)(\/|$)|\.test\.tsx?$/.test(p)) continue;
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(name)) files.push(p);
      }
    };
    walk(join(root, "src/features"));
    const writers = files
      .map((p) => ({ file: relative(root, p), src: readFileSync(p, "utf8") }))
      .filter((f) => /\b(create|update)CatalogItem\b/.test(f.src) && /\bcost_per_unit\b/.test(f.src));
    expect(writers.map((f) => f.file)).toEqual(
      expect.arrayContaining(["src/features/inventory/item-dialog.tsx", "src/features/recipes/create-ingredient-dialog.tsx", "src/features/menu/studio/fix-cost-popover.tsx"]),
    );
    const rounding = writers.filter((f) => /\begpToPiastres\(/.test(f.src) || !/\begpTextToCostPiastres\(/.test(f.src)).map((f) => f.file);
    expect(rounding).toEqual([]);
  });
});
