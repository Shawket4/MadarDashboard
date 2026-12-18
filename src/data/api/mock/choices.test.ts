// @vitest-environment node
/** The dev mock keeps contract §2: 422 with problems, 409 on a stale revision, 404 probe when off. */
import { getResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { choiceHandlers, mockChoices, resetMockChoices } from "./choices";

const call = async (method: string, path: string, body?: unknown) => {
  const res = await getResponse(
    choiceHandlers,
    new Request(`http://mock${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } }),
    }),
  );
  if (!res) throw new Error(`no mock for ${method} ${path}`);
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};

describe("mock choices API", () => {
  beforeEach(() => resetMockChoices());

  it("the template probe answers 200, and 404 when switched off", async () => {
    expect((await call("GET", "/choice-templates")).status).toBe(200);
    mockChoices.off = true;
    expect((await call("GET", "/choice-templates")).status).toBe(404);
  });

  it("an empty name is a 422 CHOICE_INVALID with the problem and its step", async () => {
    const { status, body } = await call("POST", "/choices", { name: "", kind: "list", is_active: true, sort: 0, stock: { effect: "none" }, options: [{ id: "a", name: "A", price: 0, is_active: true, staff_default: false, recipe: [] }], used_on: [], branches: [], prices: [] });
    expect(status).toBe(422);
    expect(body.code).toBe("CHOICE_INVALID");
    expect(body.vars.problems[0]).toMatchObject({ step: "kind", code: "name_required" });
  });

  it("a stale revision is a 409 CHOICE_CHANGED and a fresh one saves", async () => {
    const doc = (await call("GET", "/choices/ch_milk")).body;
    const ok = await call("PUT", "/choices/ch_milk", { ...doc, name: "Milks" });
    expect(ok.status).toBe(200);
    expect(ok.body.revision).not.toBe(doc.revision);
    const stale = await call("PUT", "/choices/ch_milk", { ...doc, name: "Again" });
    expect(stale.status).toBe(409);
    expect(stale.body.code).toBe("CHOICE_CHANGED");
  });

  it("preview answers sheets and problems and writes nothing", async () => {
    const doc = (await call("GET", "/choices/ch_milk")).body;
    const { status, body } = await call("POST", "/choices/preview?lang=en", { ...doc, name: "" });
    expect(status).toBe(200);
    expect(body.problems.map((p: { code: string }) => p.code)).toContain("name_required");
    expect(body.sheets.till.caption).toBe("pick_exactly_one");
    expect((await call("GET", "/choices/ch_milk")).body.name).toBe("Milk");
  });
});
