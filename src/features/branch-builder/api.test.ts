/**
 * The branch's own "when chits print" rule: it lives in the plan draft like
 * the till switch, but goes on the wire at the TOP level of the save, beside
 * `plan` (null = follow the business), never inside it.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const savePlan = vi.fn(async (body: { branch_id: string }) => ({ branch_id: body.branch_id, version: 2, plan: {} }));
const setQueryData = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  getGetPlanQueryKey: (p: unknown) => ["/branch-plan", p],
  getListVersionsQueryKey: (p: unknown) => ["/branch-plan/versions", p],
  savePlan: (body: { branch_id: string }) => savePlan(body),
  useCreateCode: vi.fn(),
  useGetPlan: vi.fn(),
  useListVersions: vi.fn(),
}));
vi.mock("@/data/api/query", () => ({
  queryClient: { setQueryData: (...a: unknown[]) => setQueryData(...a), invalidateQueries: vi.fn() },
}));

const { saveBranchPlan, fromView, chitRuleOf, orgChitRuleOf, tillCloseRuleOf, orgTillCloseRuleOf } = await import("./api");
const { EMPTY_PLAN, samePlan } = await import("./plan");

const lastBody = () => savePlan.mock.calls[savePlan.mock.calls.length - 1][0] as Record<string, unknown>;

// A block body: a hook that returns a function has it called as its teardown.
beforeEach(() => {
  savePlan.mockClear();
});

describe("the branch's chit rule on save", () => {
  it("follow the business sends null at the top level, not inside the plan", async () => {
    await saveBranchPlan("b1", 1, { ...EMPTY_PLAN, kitchen_chit_print: null });
    const body = lastBody();
    expect(body).toHaveProperty("kitchen_chit_print", null);
    expect(body.branch_id).toBe("b1");
    expect(body.expected_version).toBe(1);
    expect(body.plan).not.toHaveProperty("kitchen_chit_print");
  });

  it("a plan that never knew the rule also sends null (follow)", async () => {
    await saveBranchPlan("b1", 1, EMPTY_PLAN);
    expect(lastBody()).toHaveProperty("kitchen_chit_print", null);
  });

  it("an override sends its value at the top level", async () => {
    await saveBranchPlan("b1", 3, { ...EMPTY_PLAN, kitchen_chit_print: "on_tap" });
    const body = lastBody();
    expect(body.kitchen_chit_print).toBe("on_tap");
    expect(body.plan).not.toHaveProperty("kitchen_chit_print");
  });
});

describe("reading the rule off the plan view", () => {
  const wire = { devices: [], printers: [], sections: [], till_prints_kitchen: false };

  it("a view with an override gives it to the plan; the draft is dirty when it changes", () => {
    const plan = fromView({ branch_id: "b1", plan: wire, kitchen_chit_print: "on_tap" } as never);
    expect(plan.kitchen_chit_print).toBe("on_tap");
    expect(samePlan(plan, { ...plan, kitchen_chit_print: null })).toBe(false);
  });

  it("a backend from before the fields reads as follow, and an absent rule equals null", () => {
    const view = { branch_id: "b1", plan: wire } as never;
    expect(chitRuleOf(view)).toBeNull();
    expect(fromView(view).kitchen_chit_print).toBeNull();
    expect(orgChitRuleOf(view)).toBe("auto_after_receipt");
    expect(orgChitRuleOf(undefined)).toBe("auto_after_receipt");
    expect(samePlan({ ...EMPTY_PLAN }, { ...EMPTY_PLAN, kitchen_chit_print: null })).toBe(true);
  });

  it("the business's rule labels the follow line", () => {
    expect(orgChitRuleOf({ org_kitchen_chit_print: "on_tap" } as never)).toBe("on_tap");
  });
});

describe("the branch's till-report rule on save", () => {
  it("a change to hide goes at the top level, never inside the plan", async () => {
    await saveBranchPlan("b1", 1, { ...EMPTY_PLAN, till_close_report: "hide" });
    const body = lastBody();
    expect(body.till_close_report).toBe("hide");
    expect(body.plan).not.toHaveProperty("till_close_report");
  });

  it("back to follow sends null", async () => {
    await saveBranchPlan("b1", 1, { ...EMPTY_PLAN, till_close_report: null });
    expect(lastBody()).toHaveProperty("till_close_report", null);
  });

  it("a draft that never knew the rule sends nothing, so the server keeps its own", async () => {
    await saveBranchPlan("b1", 1, EMPTY_PLAN);
    expect(lastBody()).not.toHaveProperty("till_close_report");
  });

  it("is read off the view; the business's rule labels the follow line; a missing field reads as follow / show", () => {
    const wire = { devices: [], printers: [], sections: [], till_prints_kitchen: false };
    const view = { branch_id: "b1", plan: wire, till_close_report: "hide", org_till_close_report: "show" } as never;
    expect(tillCloseRuleOf(view)).toBe("hide");
    expect(fromView(view).till_close_report).toBe("hide");
    expect(orgTillCloseRuleOf(view)).toBe("show");
    const old = { branch_id: "b1", plan: wire } as never;
    expect(tillCloseRuleOf(old)).toBeNull();
    expect(orgTillCloseRuleOf(old)).toBe("show");
    expect(orgTillCloseRuleOf(undefined)).toBe("show");
  });
});
