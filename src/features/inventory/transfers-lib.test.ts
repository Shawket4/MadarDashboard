import { describe, expect, it } from "vitest";

import { Cap } from "@/generated/capabilities";
import { transferActions } from "./lib";
import {
  buildDispatchBody, buildSettingsPatch, buildTimeline, checkDispatchLine, ageParts, fmtAgeMinutes, groupRequests, lineOpenQty,
  groupByKind, isStockLocation, resolutionsFor, settleValid, transferActionsV2, transferPill, type TransferSettingsForm,
} from "./transfers-lib";

const base = { source_branch_id: "wh", destination_branch_id: "shop" };
const tr = (status: string, extra: object = {}) => ({ ...base, status, initiated_by: "destination", ...extra });
const both = new Set(["wh", "shop"]);
const shop = new Set(["shop"]);
const wh = new Set(["wh"]);
const sort = (a: string[]) => [...a].sort();

describe("transferActionsV2", () => {
  it("with initiated_by destination equals today's actions for every status and side", () => {
    for (const status of ["requested", "draft", "dispatched", "received", "cancelled"]) {
      for (const mine of [both, shop, wh]) {
        expect(sort(transferActionsV2(tr(status), mine))).toEqual(sort(transferActions(tr(status) as never, mine)));
      }
    }
  });

  it("a proposal (initiated by the source) is accepted at the destination and withdrawn at the source", () => {
    const p = tr("requested", { initiated_by: "source" });
    expect(sort(transferActionsV2(p, shop))).toEqual(["accept", "decline"]);
    expect(sort(transferActionsV2(p, wh))).toEqual(["cancel", "edit"]);
  });

  it("accept needs .approve when approval is needed", () => {
    const needs = tr("requested", { approval_needed: true });
    const onlyCreate = (c: string) => c !== Cap.inventoryTransfersApprove;
    expect(transferActionsV2(needs, wh, onlyCreate as never)).toEqual(["decline"]);
    expect(transferActionsV2(needs, wh)).toContain("accept");
  });

  it("close only when partial receipts are on, at the destination", () => {
    expect(transferActionsV2(tr("dispatched"), shop)).toEqual(["receive"]);
    expect(sort(transferActionsV2(tr("dispatched"), shop, undefined, { transfer_partial_receive: true }))).toEqual(["close", "receive"]);
    expect(transferActionsV2(tr("dispatched"), wh, undefined, { transfer_partial_receive: true })).toEqual(["cancel"]);
  });

  it("resolve: the source, on a received transfer with an open difference", () => {
    const r = tr("received", { differences: [{ state: "open" }] });
    expect(transferActionsV2(r, wh)).toEqual(["resolve"]);
    expect(transferActionsV2(r, shop)).toEqual([]);
    expect(transferActionsV2(tr("received", { differences: [{ state: "resolved" }] }), wh)).toEqual([]);
  });
});

describe("pill, grouping, age", () => {
  it("words the pill", () => {
    expect(transferPill({ status: "requested", initiated_by: "source" }).key).toBe("status.proposed");
    expect(transferPill({ status: "requested", initiated_by: "destination" }).key).toBe("status.requested");
    expect(transferPill({ status: "draft", accepted: { at: "x" } }).key).toBe("status.accepted");
    expect(transferPill({ status: "draft" }).key).toBe("status.draft");
  });

  it("splits requests into waiting for you and the other side", () => {
    const mine = tr("requested", { id: "a", initiated_by: "source" }); // accepted at shop
    const theirs = tr("requested", { id: "b", initiated_by: "destination" }); // accepted at wh
    const g = groupRequests([mine, theirs], shop);
    expect(g.waiting).toEqual([mine]);
    expect(g.other).toEqual([theirs]);
  });

  it("splits ages", () => {
    expect(ageParts(40)).toEqual({ h: 0, m: 40, mm: "40" });
    expect(ageParts(60)).toEqual({ h: 1, m: 0, mm: "00" });
    expect(ageParts(26 * 60 + 30)).toEqual({ h: 26, m: 30, mm: "30" });
  });

  it("words ages through t()", () => {
    const t = ((_k: string, o: { m: number; h?: number; defaultValue: string }) => o.defaultValue) as never;
    expect(fmtAgeMinutes(t, 40)).toBe("40 m");
    expect(fmtAgeMinutes(t, 60)).toBe("1 h 0 m");
    expect(fmtAgeMinutes(t, 26 * 60 + 30)).toBe("26 h 30 m");
  });

  it("what is still open", () => {
    expect(lineOpenQty({ qty_sent: 12, qty_received: 11 })).toBe(1);
    expect(lineOpenQty({ qty_sent: 12, qty_received: null })).toBe(12);
    expect(lineOpenQty({ qty_sent: 12, qty_received: 13 })).toBe(0);
  });
});

describe("dispatch", () => {
  it("refuses more, and less without a note", () => {
    expect(checkDispatchLine(12, 13, "x")).toBe("more");
    expect(checkDispatchLine(12, 10, "")).toBe("less_needs_note");
    expect(checkDispatchLine(12, 10, "short")).toBeNull();
    expect(checkDispatchLine(12, 0, "none")).toBeNull();
    expect(checkDispatchLine(12, 12, "")).toBeNull();
    expect(checkDispatchLine(12, -1, "x")).toBe("negative");
  });

  it("sends no body for a plain dispatch", () => {
    const lines = [{ id: "l1", planned: 12 }];
    expect(buildDispatchBody(lines, { l1: "12" }, {}, null)).toBeUndefined();
    expect(buildDispatchBody(lines, { l1: "10" }, { l1: "short" }, null)).toEqual({ lines: [{ line_id: "l1", qty: 10, note: "short" }] });
    expect(buildDispatchBody(lines, { l1: "12" }, {}, "2026-12-18T08:30:00Z")).toEqual({ expected_at: "2026-12-18T08:30:00Z" });
  });
});

describe("settle", () => {
  it("short lines offer short-only options, over lines the others", () => {
    expect(resolutionsFor(-1)).toEqual(["loss", "resend", "not_sent"]);
    expect(resolutionsFor(3)).toEqual(["sender_correction", "keep"]);
  });
  it("loss needs charged_to; a non-fitting option is refused", () => {
    expect(settleValid(-1, "loss", null)).toBe(false);
    expect(settleValid(-1, "loss", "carrier")).toBe(true);
    expect(settleValid(-1, "resend", null)).toBe(true);
    expect(settleValid(-1, "keep", null)).toBe(false);
    expect(settleValid(2, "not_sent", null)).toBe(false);
  });
});

describe("timeline", () => {
  it("orders events oldest first and shows a proposal as Proposed", () => {
    const ev = buildTimeline({
      status: "received", initiated_by: "source",
      created: { at: "2026-12-17T10:00:00Z", by_name: "A" },
      requested: { at: "2026-12-17T10:00:00Z", by_name: "A" },
      accepted: { at: "2026-12-18T06:30:00Z", by_name: "B" },
      dispatched: { at: "2026-12-18T07:00:00Z", by_name: "B" },
      receipts: [{ at: "2026-12-18T09:00:00Z", by_name: "C", lines: [] }],
      closed: { at: "2026-12-18T10:00:00Z", by_name: "C" },
    });
    expect(ev.map((e) => e.kind)).toEqual(["proposed", "accepted", "sent", "receipt", "closed"]);
  });
});

describe("settings patch", () => {
  const cur: TransferSettingsForm = {
    transfer_rule: "open", transfer_approve_over: null, transfer_partial_receive: false, transfer_difference_review: false,
    transfer_pricing: "cost", transfer_markup_bp: 0, transfer_overdue_hours: 24, markups: { b1: null },
  };
  it("sends only changed fields plus the variance pct", () => {
    expect(buildSettingsPatch(cur, cur, 5)).toEqual({ stocktake_variance_threshold_pct: 5 });
    expect(buildSettingsPatch(cur, { ...cur, transfer_rule: "request_accept", transfer_approve_over: 500000 }, 5)).toEqual({
      stocktake_variance_threshold_pct: 5, transfer_rule: "request_accept", transfer_approve_over: 500000,
    });
    expect(buildSettingsPatch(cur, { ...cur, markups: { b1: 2000 } }, 5)).toEqual({
      stocktake_variance_threshold_pct: 5, transfer_location_markups: [{ branch_id: "b1", markup_bp: 2000 }],
    });
  });
});

describe("location kinds", () => {
  it("a factory is a stock location like a warehouse (so Replenish shows for it); a branch is not", () => {
    expect(isStockLocation("factory")).toBe(true);
    expect(isStockLocation("warehouse")).toBe(true);
    expect(isStockLocation("branch")).toBe(false);
    expect(isStockLocation(undefined)).toBe(false);
  });

  it("pickers group Factories, Warehouses, Branches in that order", () => {
    const g = groupByKind([
      { id: "b", kind: "branch" }, { id: "w", kind: "warehouse" }, { id: "f", kind: "factory" }, { id: "b2" },
    ]);
    expect(g.map((x) => x.kind)).toEqual(["factory", "warehouse", "branch"]);
    expect(g[2].items.map((i) => i.id)).toEqual(["b", "b2"]);
    expect(groupByKind([{ id: "b", kind: "branch" }]).map((x) => x.kind)).toEqual(["branch"]);
  });
});

describe("transferTabValues", () => {
  it("follows the Release D screens, Internal charges under cost-plus, Cancelled last (decision 16b)", async () => {
    const { transferTabValues } = await import("./transfers-lib");
    expect(transferTabValues("cost")).toEqual(["requested", "draft", "dispatched", "differences", "received", "all", "cancelled"]);
    expect(transferTabValues(null)).toEqual(transferTabValues("cost"));
    expect(transferTabValues("cost_plus")).toEqual(["requested", "draft", "dispatched", "differences", "received", "all", "charges", "cancelled"]);
  });
});
