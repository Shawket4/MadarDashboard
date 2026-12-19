import { Fragment } from "react";
import { useTranslation } from "react-i18next";

import type { StockTransfer } from "@/data/api/generated/models";
import { fmtDate, fmtNumber, fmtTime } from "@/lib/format";
import { buildTimeline, isRequestAccept, lineOpenQty, type TimelineEvent, type TransferSettings } from "./transfers-lib";

/** Newest last, grouped by day, times in the org zone (the house helpers). */
export function TransferTimeline({ transfer: tr, settings }: { transfer: StockTransfer; settings?: TransferSettings | null }) {
  const { t, i18n } = useTranslation();
  const byLine = new Map(tr.lines.map((l) => [l.id, l]));
  const qtyOf = (l: StockTransfer["lines"][number], q: number) => `${fmtNumber(q)} ${l.ingredient_name}`;
  const list = (parts: string[]) => parts.join(" · ");

  const label = (k: TimelineEvent["kind"]) => ({
    requested: t("inventory.transfers.requestedBy", "Requested"),
    proposed: t("inventory.transfers.proposedBy", "Proposed"),
    created: t("inventory.transfers.createdBy", "Created"),
    accepted: t("inventory.transfers.acceptedBy", "Accepted"),
    sent: t("inventory.transfers.dispatchedBy", "Sent"),
    receipt: t("inventory.transfers.receivedBy", "Received"),
    received: t("inventory.transfers.receivedBy", "Received"),
    closed: t("inventory.transfers.closedBy", "Closed"),
    settled: t("inventory.transfers.settledBy", "Difference settled"),
    cancelled: t("inventory.transfers.cancelledBy", "Cancelled"),
  })[k];

  const detail = (e: TimelineEvent): string | null => {
    switch (e.kind) {
      case "requested":
      case "proposed":
      case "created":
        return list(tr.lines.map((l) => qtyOf(l, l.qty_requested ?? l.qty_sent)));
      case "accepted":
        return isRequestAccept(settings)
          ? t("inventory.transfers.quantitiesFixed", { list: new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(tr.lines.map((l) => fmtNumber(l.qty_sent))), defaultValue: "Quantities fixed at {{list}}" })
          : null;
      case "sent": {
        const base = list(tr.lines.map((l) => qtyOf(l, l.qty_sent)));
        return e.detail ? `${base} · ${t("inventory.transfers.expectedAt", { time: fmtTime(e.detail), defaultValue: `Expected ${fmtTime(e.detail)}` })}` : base;
      }
      case "receipt": {
        const all = tr.receipts ?? [];
        const idx = all.findIndex((x) => x.at === e.at && x.by_name === e.by_name);
        const r = all[idx];
        if (!r) return null;
        const got = list(r.lines.filter((x) => x.qty > 0).map((x) => { const l = byLine.get(x.line_id); return l ? qtyOf(l, x.qty) : fmtNumber(x.qty); }));
        const open = tr.closed ? 0 : tr.lines.reduce((s, l) => s + lineOpenQty(l), 0);
        return open > 0 && idx === all.length - 1
          ? `${got} · ${t("inventory.transfers.keptInTransit", { qty: fmtNumber(open), defaultValue: `${fmtNumber(open)} kept in transit` })}`
          : got;
      }
      case "closed":
        return e.detail ?? null;
      case "settled":
        return e.detail ? t(`inventory.transfers.resolution.${({ loss: "loss", resend: "resend", not_sent: "notSent", sender_correction: "senderCorrection", keep: "keep" } as Record<string, string>)[e.detail] ?? "keep"}`, { from: tr.source_branch_name, defaultValue: e.detail }) : null;
      default:
        return null;
    }
  };

  const events = buildTimeline(tr);
  // A day heading before the first event of each day (no variable carried across the map).
  const days = events.map((e) => fmtDate(e.at));
  return (
    <ol className="space-y-2">
      {events.map((e, i) => {
        const day = days[i];
        const head = i === 0 || days[i - 1] !== day ? <li key={`d-${i}`} className="pt-1 text-xs font-medium text-muted-foreground">{day}</li> : null;
        const d = detail(e);
        return (
          <Fragment key={i}>
            {head}
            <li className="flex justify-between gap-3 text-sm">
              <span className="min-w-0">
                <span className="font-medium">{label(e.kind)}</span>
                <span className="text-muted-foreground"> · {e.by_name}</span>
                {d ? <span className="block text-xs text-muted-foreground">{d}</span> : null}
              </span>
              <span className="tabular shrink-0 text-xs text-muted-foreground">{fmtTime(e.at)}</span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
