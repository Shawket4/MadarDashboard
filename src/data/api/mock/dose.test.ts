// @vitest-environment node
/**
 * The dev mock's dose rule must keep the wire contract it stands in for
 * (MadarRust `src/menu/dose.rs`), here the unit's Arabic word: left out of a
 * save it is kept, `""` clears it, over 12 characters is a 400, it is answered
 * only when set, and the sugar preset carries it.
 */
import { getResponse } from "msw";
import { describe, expect, it } from "vitest";

import type { GroupAmount } from "@/data/api/generated/models";

import { doseHandlers } from "./dose";

const call = async (method: string, path: string, body?: unknown) => {
  const res = await getResponse(
    doseHandlers,
    new Request(`http://mock${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } }),
    }),
  );
  if (!res) throw new Error(`no mock for ${method} ${path}`);
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};
const sugarRule = async (): Promise<GroupAmount> => {
  const { body } = await call("GET", "/modifier-groups");
  return (body as { id: string; amount: GroupAmount }[]).find((g) => g.id === "grp_sugar")!.amount;
};
const RULE = { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp" };

describe("the dose mock: the unit's Arabic word", () => {
  it("the sugar preset fills it", async () => {
    const { body } = await call("GET", "/dose-presets");
    expect(body).toEqual([{ key: "sugar", rule: expect.objectContaining({ unit: "tsp", unit_ar: "معلقة" }) }]);
  });

  it("is kept when left out, stored trimmed when sent, cleared by an empty word, and answered only when set", async () => {
    expect((await sugarRule()).unit_ar).toBe("معلقة");
    // An older editor leaves it out: kept.
    expect((await call("PUT", "/modifier-groups/grp_sugar/amount", RULE)).body).toMatchObject({ unit_ar: "معلقة" });
    expect((await sugarRule()).unit_ar).toBe("معلقة");
    // Sent: stored trimmed.
    expect((await call("PUT", "/modifier-groups/grp_sugar/amount", { ...RULE, unit_ar: " مِعلقة " })).body).toMatchObject({ unit_ar: "مِعلقة" });
    // "" clears it, and a rule with none does not carry the key.
    const cleared = await call("PUT", "/modifier-groups/grp_sugar/amount", { ...RULE, unit_ar: "" });
    expect(cleared.status).toBe(200);
    expect(cleared.body).not.toHaveProperty("unit_ar");
    expect(await sugarRule()).not.toHaveProperty("unit_ar");
  });

  it("over 12 characters is refused, and nothing is stored", async () => {
    await call("PUT", "/modifier-groups/grp_sugar/amount", { ...RULE, unit_ar: "معلقة" });
    const refused = await call("PUT", "/modifier-groups/grp_sugar/amount", { ...RULE, unit_ar: "م".repeat(13) });
    expect(refused).toMatchObject({ status: 400, body: { code: "DOSE_RULE_INVALID" } });
    expect((await sugarRule()).unit_ar).toBe("معلقة");
  });
});
