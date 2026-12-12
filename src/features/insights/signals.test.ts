import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import type { Signal } from "@/data/api/generated/models";
import { signalLabel, signalReason } from "./signals";

/** The key's English default, as i18next answers with no resources. */
const t = ((key: string, opts?: unknown) =>
  typeof opts === "string" ? opts : ((opts as { defaultValue?: string } | undefined)?.defaultValue ?? key)) as unknown as TFunction;

const signal = (params: Record<string, unknown>): Signal =>
  ({ kind: "recipe_incomplete", params, link: "studio_recipe" }) as unknown as Signal;

describe("recipe_incomplete", () => {
  it("says a partly-costed recipe is partly costed (sweep CAT-6)", () => {
    expect(signalLabel(t, "recipe_incomplete", { partial: true })).toBe("Partly costed");
    expect(signalReason(t, signal({ partial: true }))).toBe(
      "Some ingredients have no cost yet, so the margin is unknown",
    );
  });

  it("keeps the old words when nothing is priced, or the server is older", () => {
    expect(signalLabel(t, "recipe_incomplete", {})).toBe("No recipe");
    expect(signalLabel(t, "recipe_incomplete")).toBe("No recipe");
    expect(signalReason(t, signal({}))).toBe("Recipe incomplete — cost unknown");
  });
});
