/**
 * The reason pill's tone and words, and the line a flag's `details` earn under
 * it (Access ▸ Review). Pure: no render.
 */
import { describe, expect, it } from "vitest";

import en from "@/i18n/locales/en.json";
import ar from "@/i18n/locales/ar.json";
import { fmtMoney } from "@/lib/format";

import { flagDetailLines, REASON_TONE, reasonKey } from "./flag-detail";

/** A stand-in money formatter, so the figures are easy to read in the expectations. */
const money = (p: number) => `M${p}`;

const flag = (reason: string, details: unknown, approver_name: string | null = null) => ({ reason, details, approver_name });

/** Follow a dotted key through a locale file. */
function lookup(locale: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined), locale);
}

describe("REASON_TONE", () => {
  it("gives every new reason its tone", () => {
    expect(REASON_TONE).toMatchObject({
      bill_mismatch: "warning",
      settled_twice: "danger",
      approved_offline: "warning",
      author_not_on_device: "danger",
      discarded: "danger",
      value_unknown: "warning",
    });
  });

  it("has English and Arabic words for every reason it knows", () => {
    for (const reason of Object.keys(REASON_TONE)) {
      const key = reasonKey(reason);
      expect(lookup(en, key), `en ${key}`).toEqual(expect.any(String));
      expect(lookup(ar, key), `ar ${key}`).toEqual(expect.any(String));
      expect(lookup(ar, key)).not.toBe(lookup(en, key));
    }
  });
});

describe("flagDetailLines", () => {
  it("approved_offline: who approved, from the row first, else from the details", () => {
    expect(flagDetailLines(flag("approved_offline", { approver_name: "Details Name" }, "Karim Saleh"), money)).toEqual([
      { key: "access.review.detail.approvedBy", vars: { name: "Karim Saleh" } },
    ]);
    expect(flagDetailLines(flag("approved_offline", { approver_name: "Karim Saleh", token_problem: "token expired" }), money)).toEqual([
      { key: "access.review.detail.approvedBy", vars: { name: "Karim Saleh" } },
    ]);
  });

  it("author_not_on_device: the name the record carried", () => {
    expect(flagDetailLines(flag("author_not_on_device", { claimed_author_id: "u-2", claimed_author_name: "Mona Adel", device_id: "d-1" }), money)).toEqual([
      { key: "access.review.detail.claimedAuthor", vars: { name: "Mona Adel" } },
    ]);
  });

  it("bill_mismatch: both totals", () => {
    expect(
      flagDetailLines(flag("bill_mismatch", { server_total: 12_000, till_total: 11_500, server_subtotal: 10_000, booked_subtotal: 9_500, reason: "x" }), money),
    ).toEqual([{ key: "access.review.detail.billTotals", vars: { server: "M12000", till: "M11500" } }]);
  });

  it("settled_twice: what was booked and what the other till took", () => {
    expect(
      flagDetailLines(
        flag("settled_twice", { booked_total: 30_000, other_total: 29_000, other_payment_method: "cash", booked_till_id: "t1", other_till_id: "t2" }),
        money,
      ),
    ).toEqual([{ key: "access.review.detail.settledTwice", vars: { booked: "M30000", other: "M29000" } }]);
  });

  it("discarded: the amount, then who approved when someone did", () => {
    expect(flagDetailLines(flag("discarded", { op_type: "RefundOrder", amount_minor: 5_000, approver_name: "Karim Saleh", last_error: "refused" }), money)).toEqual([
      { key: "access.review.detail.discardedAmount", vars: { amount: "M5000" } },
      { key: "access.review.detail.approvedBy", vars: { name: "Karim Saleh" } },
    ]);
    expect(flagDetailLines(flag("discarded", { op_type: "VoidOrder", amount_minor: null, approver_name: null }, "Row Name"), money)).toEqual([
      { key: "access.review.detail.approvedBy", vars: { name: "Row Name" } },
    ]);
    // A zero amount is still an amount.
    expect(flagDetailLines(flag("discarded", { amount_minor: 0 }), money)).toEqual([
      { key: "access.review.detail.discardedAmount", vars: { amount: "M0" } },
    ]);
  });

  it("value_unknown: the till's figure, then who approved (row first, else details)", () => {
    expect(flagDetailLines(flag("value_unknown", { stated_value_minor: 4_250, approver_id: "u-9", approver_name: "Karim Saleh" }), money)).toEqual([
      { key: "access.review.detail.statedValue", vars: { amount: "M4250" } },
      { key: "access.review.detail.approvedBy", vars: { name: "Karim Saleh" } },
    ]);
    expect(flagDetailLines(flag("value_unknown", { stated_value_minor: 4_250, approver_name: "Details Name" }, "Row Name"), money)).toEqual([
      { key: "access.review.detail.statedValue", vars: { amount: "M4250" } },
      { key: "access.review.detail.approvedBy", vars: { name: "Row Name" } },
    ]);
    // A missing figure drops its part; the approver still shows.
    expect(flagDetailLines(flag("value_unknown", { approver_id: "u-9", approver_name: "Karim Saleh" }), money)).toEqual([
      { key: "access.review.detail.approvedBy", vars: { name: "Karim Saleh" } },
    ]);
    // A missing approver drops its part; the figure still shows.
    expect(flagDetailLines(flag("value_unknown", { stated_value_minor: 0, approver_id: "u-9", approver_name: null }), money)).toEqual([
      { key: "access.review.detail.statedValue", vars: { amount: "M0" } },
    ]);
  });

  it("missing or malformed fields drop the line, never throw", () => {
    const empty = [
      flag("approved_offline", {}),
      flag("approved_offline", { approver_name: "   " }, "  "),
      flag("author_not_on_device", { claimed_author_id: "u-2", claimed_author_name: null }),
      flag("bill_mismatch", { server_total: 12_000 }),
      flag("bill_mismatch", { server_total: "12000", till_total: 11_500 }),
      flag("settled_twice", { other_total: 29_000 }),
      flag("settled_twice", { booked_total: Number.NaN, other_total: 29_000 }),
      flag("discarded", { amount_minor: "50" }),
      flag("discarded", {}),
      flag("value_unknown", {}),
      flag("value_unknown", { stated_value_minor: "4250", approver_id: "u-9", approver_name: "  " }),
      flag("value_unknown", { stated_value_minor: Number.POSITIVE_INFINITY, approver_name: null }),
    ];
    for (const f of empty) expect(flagDetailLines(f, money), JSON.stringify(f)).toEqual([]);
    for (const details of [undefined, null, "oops", 7, [1, 2]]) {
      for (const reason of Object.keys(REASON_TONE)) expect(flagDetailLines(flag(reason, details), money)).toEqual([]);
    }
  });

  it("adds nothing for the older reasons, even with an approver on the row", () => {
    for (const reason of ["stale_snapshot", "unauthorized_offline", "pin_wrong_branch", "something_new"]) {
      expect(flagDetailLines(flag(reason, { attempts: 3, approver_name: "Karim" }, "Karim"), money)).toEqual([]);
    }
  });

  it("formats with the app's money formatter by default", () => {
    const [line] = flagDetailLines(flag("bill_mismatch", { server_total: 12_000, till_total: 11_550 }));
    expect(line?.vars).toEqual({ server: fmtMoney(12_000), till: fmtMoney(11_550) });
  });

  it("has English and Arabic words for every detail line, with the same placeholders", () => {
    const keys = ["approvedBy", "claimedAuthor", "billTotals", "settledTwice", "discardedAmount", "statedValue"].map((k) => `access.review.detail.${k}`);
    const holes = (s: unknown) => String(s).match(/\{\{\w+\}\}/g)?.sort();
    for (const key of keys) {
      expect(lookup(en, key), `en ${key}`).toEqual(expect.any(String));
      expect(lookup(ar, key), `ar ${key}`).toEqual(expect.any(String));
      expect(holes(lookup(ar, key)), key).toEqual(holes(lookup(en, key)));
    }
  });
});
