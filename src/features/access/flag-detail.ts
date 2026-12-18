/**
 * Reading a replay flag's `capability` cell.
 *
 * The reason vocabulary (`authz_replay_flags.reason`) is fixed, so the server
 * carries the DETAIL of a flag in the capability cell as `capability:detail` —
 * `orders.staff_drink.record:comp_mismatch`. For those rows the reason alone
 * misleads: a till whose comp differs from the server's did nothing "without
 * the permission". The detail is what happened, so where we know its wording
 * it takes the "What happened" cell, and the capability is named like a person
 * would name it rather than shown as a key.
 *
 * Also here: the reason pill's tone and wording key (`REASON_TONE`,
 * `reasonKey`), and the one line under the pill that a flag's `details` earn
 * (`flagDetailLines`), kept out of the page so they are tested without a render.
 */
import type { StatusTone } from "@/components/app/status-pill";
import type { ReplayFlag } from "@/data/api/generated/models";
import { fmtMoney } from "@/lib/format";

/**
 * The tone of each `authz_replay_flags.reason`. A reason missing here still
 * shows, neutral, under its raw name, so a new server reason is never hidden.
 */
export const REASON_TONE: Record<string, StatusTone> = {
  stale_snapshot: "info",
  unauthorized_offline: "danger",
  pin_wrong_branch: "warning",
  // About a bill, not a permission.
  bill_mismatch: "warning",
  settled_twice: "danger",
  // About trust: what the server could not check.
  approved_offline: "warning",
  author_not_on_device: "danger",
  discarded: "danger",
  // A waste the server could not value, approved (server-checked) at the till's figure.
  value_unknown: "warning",
};

/** The i18n key of a reason's wording (`access.review.reasons.*`). */
export function reasonKey(reason: string) {
  return `access.review.reasons.${reason}`;
}

/** One part of the line under the reason pill: an i18n key and its filled-in values. */
export interface FlagDetailLine {
  key: string;
  vars: Record<string, string>;
}

type FlagForDetail = Pick<ReplayFlag, "reason" | "approver_name"> & { details?: unknown };

/** The details object, or an empty one for anything else (an older server sends none). */
function detailsOf(flag: FlagForDetail): Record<string, unknown> {
  const d = flag.details;
  return d && typeof d === "object" && !Array.isArray(d) ? (d as Record<string, unknown>) : {};
}

function text(d: Record<string, unknown>, key: string): string | null {
  const v = d[key];
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

/** A money figure in piastres; anything that is not a finite number is missing. */
function minor(d: Record<string, unknown>, key: string): number | null {
  const v = d[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/**
 * What a flag's `details` add under its reason, as parts of one line
 * (`access.review.detail.*`, joined with " · "). A field that is missing or
 * the wrong shape drops its part, never the page. The server's own English
 * (`token_problem`, `last_error`) is never shown.
 */
export function flagDetailLines(flag: FlagForDetail, money: (piastres: number) => string = (p) => fmtMoney(p)): FlagDetailLine[] {
  const d = detailsOf(flag);
  const approver = (flag.approver_name?.trim() || null) ?? text(d, "approver_name");
  const approvedBy = (): FlagDetailLine[] => (approver ? [{ key: "access.review.detail.approvedBy", vars: { name: approver } }] : []);

  switch (flag.reason) {
    case "approved_offline":
      return approvedBy();
    case "discarded": {
      const amount = minor(d, "amount_minor");
      return [...(amount != null ? [{ key: "access.review.detail.discardedAmount", vars: { amount: money(amount) } }] : []), ...approvedBy()];
    }
    case "value_unknown": {
      const stated = minor(d, "stated_value_minor");
      return [...(stated != null ? [{ key: "access.review.detail.statedValue", vars: { amount: money(stated) } }] : []), ...approvedBy()];
    }
    case "author_not_on_device": {
      const name = text(d, "claimed_author_name");
      return name ? [{ key: "access.review.detail.claimedAuthor", vars: { name } }] : [];
    }
    case "bill_mismatch": {
      const server = minor(d, "server_total");
      const till = minor(d, "till_total");
      return server != null && till != null
        ? [{ key: "access.review.detail.billTotals", vars: { server: money(server), till: money(till) } }]
        : [];
    }
    case "settled_twice": {
      const booked = minor(d, "booked_total");
      const other = minor(d, "other_total");
      return booked != null && other != null
        ? [{ key: "access.review.detail.settledTwice", vars: { booked: money(booked), other: money(other) } }]
        : [];
    }
    default:
      return [];
  }
}

/** Every detail the staff-drink replay path can write (staff-drink-comp contract §2). */
const STAFF_DRINK_DETAILS: Record<string, StatusTone> = {
  comp_mismatch: "warning",
  overspent: "warning",
  device_overcounted: "info",
  duplicate_id: "warning",
  pool_off: "danger",
  no_eligible_items: "danger",
  item_not_eligible: "danger",
  note_required: "warning",
};

/**
 * A sale rung offline dialled a dose outside what its size is allowed today
 * (the size's ceiling changed while the order was queued). The sale is kept as
 * dialled; `orders.dose` names the subject, it is not a permission.
 */
const DOSE_DETAILS: Record<string, StatusTone> = {
  outside_range: "warning",
};

/**
 * A sale a till rang has a price or quantity over the server's limits. It is
 * booked as rung and flagged, never refused. `orders.create` names the subject.
 */
const CREATE_DETAILS: Record<string, StatusTone> = {
  amount_over_cap: "warning",
};

/**
 * A money op queued by someone deleted or deactivated before the till sent it.
 * The sale was rung while they were on the till, so it is kept under their
 * name and flagged rather than refused (a refusal would leave it dead on the
 * till and the drawer short). `pos.sign_in` names the subject.
 */
const REMOVED_AUTHOR_DETAILS: Record<string, StatusTone> = {
  author_deleted: "warning",
  author_inactive: "warning",
};

const DETAILS: Record<string, Record<string, StatusTone>> = {
  "orders.staff_drink.record": STAFF_DRINK_DETAILS,
  "orders.dose": DOSE_DETAILS,
  "orders.create": CREATE_DETAILS,
  "pos.sign_in": REMOVED_AUTHOR_DETAILS,
};

export interface FlagCapability {
  /** The capability key with any detail removed. */
  capability: string;
  detail: string | null;
  /** i18n key + tone for a detail whose wording we own; null otherwise. */
  known: { key: string; tone: StatusTone } | null;
}

export function readFlagCapability(cell: string): FlagCapability {
  const at = cell.indexOf(":");
  if (at < 0) return { capability: cell, detail: null, known: null };
  const capability = cell.slice(0, at);
  const detail = cell.slice(at + 1);
  const tone = DETAILS[capability]?.[detail];
  return {
    capability,
    detail,
    known: tone ? { key: `access.review.details.${capability.replaceAll(".", "_")}.${detail}`, tone } : null,
  };
}
