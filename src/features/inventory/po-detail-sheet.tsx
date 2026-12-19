import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Check, Copy, Factory, PackageCheck, Pencil, Scale, SendHorizonal, Undo2, Warehouse, X, XCircle } from "lucide-react";

import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/app/status-pill";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { useGetPurchaseOrder, useListBranches, useListPoReceipts } from "@/data/api/generated/api";
import type { GoodsReceipt, PurchaseOrderFull } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDate, fmtDateTime, fmtMoney, fmtNumber } from "@/lib/format";
import { PO_STATUS_TONES, poActions, poLineBackorder, type PoAction } from "./lib";
import { poRef, isRfq } from "./po-send";
import { ReturnDialog } from "./return-dialog";
import { PoAlternativesDialog } from "./po-alternatives-dialog";

export type PoSheetAction = PoAction | "alternative" | "send_pdf" | "send_whatsapp";

interface Props {
  poId: string | null;
  onOpenChange: (open: boolean) => void;
  /** The page runs every step (it owns the dialogs and the refresh); the sheet only asks. */
  onAction: (action: PoSheetAction, po: PurchaseOrderFull) => void;
  busy?: boolean;
}

interface Stamp { at: string; text: string; note?: string | null }

/** "Created · " with no name known reads "Created". */
const stamped = (t: TFunction, key: string, def: string, name?: string | null, when?: string) =>
  t(key, def, { name: name ?? "", when: when ?? "" }).replace(/^\s*\u00b7\s*/, "").replace(/\s*\u00b7\s*$/, "");

/** The order's history, oldest first, from the stamps the server keeps (receipts are the deliveries). */
export function poTimeline(t: TFunction, po: PurchaseOrderFull, receipts: GoodsReceipt[]): Stamp[] {
  const out: Stamp[] = [{ at: po.created_at, text: stamped(t, "inventory.purchasing.timeline.created", "Created · {{name}}", po.created_by_name) }];
  if (po.submitted_at) out.push({ at: po.submitted_at, text: stamped(t, "inventory.purchasing.timeline.submitted", "Submitted for approval · {{name}}", po.submitted_by_name) });
  if (po.rejected_at) out.push({ at: po.rejected_at, text: stamped(t, "inventory.purchasing.timeline.rejected", "Sent back · {{name}}", po.rejected_by_name), note: po.reject_note });
  if (po.approved_at) out.push({ at: po.approved_at, text: stamped(t, "inventory.purchasing.timeline.approved", "Approved and ordered · {{name}}", po.approved_by_name) });
  if (po.sent_at) out.push({ at: po.sent_at, text: stamped(t, "inventory.purchasing.timeline.sent", "Sent to the supplier · {{name}}", po.sent_by_name) });
  for (const r of receipts.filter((x) => !x.is_return)) {
    out.push({
      at: r.received_at,
      text: stamped(t, "inventory.purchasing.timeline.received", "Received · {{name}}", r.received_by_name),
      note: r.delivery_note_ref ? `${t("inventory.purchasing.deliveryNote", "Delivery note")}: ${r.delivery_note_ref}` : null,
    });
  }
  if (po.closed_short && po.closed_short_at) {
    out.push({
      at: po.closed_short_at,
      text: stamped(t, "inventory.purchasing.timeline.closedShort", "Closed short · {{name}}", po.closed_short_by_name),
      note: po.closed_short_reason ? t("inventory.purchasing.closedShort", "Closed short: {{reason}}", { reason: po.closed_short_reason }) : null,
    });
  }
  if (po.status === "cancelled") {
    out.push({ at: po.updated_at, text: stamped(t, "inventory.purchasing.timeline.cancelled", "Cancelled · {{name}}"), note: po.cancel_note });
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

/** One order, opened from its row: lines and backorder, the approval, the history, and every step open to this person. */
export function PoDetailSheet({ poId, onOpenChange, onAction, busy }: Props) {
  const { t, i18n } = useTranslation();
  const side = i18n.dir() === "rtl" ? "left" : "right";
  const authz = useAuthz();
  const canEdit = authz.can(Cap.purchasingOrdersEdit);
  const canApprove = authz.can(Cap.purchasingOrdersApprove);
  const canCreate = authz.can(Cap.purchasingOrdersCreate);
  const q = useGetPurchaseOrder(poId ?? "", { query: { enabled: !!poId } });
  const receiptsQ = useListPoReceipts(poId ?? "", { query: { enabled: !!poId } });
  const orgId = useOrgId();
  const branchesQ = useListBranches({ org_id: orgId ?? "" }, { query: { enabled: !!poId && !!orgId } });
  const [returnOpen, setReturnOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const po = q.data;
  const placeKind = (Array.isArray(branchesQ.data) ? branchesQ.data : []).find((b) => b.id === po?.branch_id)?.kind as string | undefined;
  const receipts = useMemo(() => (Array.isArray(receiptsQ.data) ? receiptsQ.data : []), [receiptsQ.data]);
  const timeline = useMemo(() => (po ? poTimeline(t, po, receipts) : []), [t, po, receipts]);
  const actions = po ? poActions(po, { payables: true, canEdit, canApprove }) : [];

  const total = po?.total ?? 0;
  const line = po?.approval_line ?? null;
  const over = line != null && total > line ? total - line : 0;
  const lead = po?.expected_at
    ? Math.max(Math.round((new Date(po.expected_at).getTime() - new Date(po.created_at).getTime()) / 86_400_000), 0)
    : null;

  const ask = (a: PoSheetAction) => po && onAction(a, po);
  const ref = po ? poRef(po) : "";

  return (
    <>
      <Sheet open={!!poId} onOpenChange={onOpenChange}>
        <SheetContent side={side} className="flex w-full flex-col gap-0 sm:max-w-xl">
          <SheetHeader>
            <SheetTitle className="flex flex-wrap items-center gap-2">
              <span className="font-mono">{ref || "…"}</span>
              {po ? (
                <StatusPill popOn={po.status} tone={PO_STATUS_TONES[po.status] ?? "neutral"}>
                  {t(`inventory.purchasing.statuses.${po.status}`, po.status)}
                </StatusPill>
              ) : null}
              {po?.is_late ? <StatusPill tone="danger" size="sm">{t("inventory.purchasing.late", "Late")}</StatusPill> : null}
            </SheetTitle>
            <SheetDescription className="flex flex-wrap items-center gap-1.5">
              {po?.supplier_name ?? "—"}
              <span aria-hidden>→</span>
              {po?.branch_name ? (
                <span className="inline-flex items-center gap-1">
                  {t("inventory.purchasing.deliversTo", "Delivers to")}:
                  {placeKind === "factory" ? <Factory className="size-3.5" aria-hidden /> : null}
                  {placeKind === "warehouse" ? <Warehouse className="size-3.5" aria-hidden /> : null}
                  {po.branch_name}
                </span>
              ) : null}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="min-h-0 flex-1 px-4">
            {!po ? (
              <div className="space-y-2 py-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-24 w-full" /></div>
            ) : (
              <div className="space-y-5 pb-4">
                {po.status === "to_approve" ? (
                  <section className="space-y-1.5 rounded-lg border bg-muted/40 p-3" data-testid="po-approval-panel">
                    <div className="flex justify-between text-sm">
                      <span>{t("inventory.purchasing.orderTotal", "Order total")}</span>
                      <span className="font-mono font-semibold"><bdi>{fmtMoney(total)}</bdi></span>
                    </div>
                    {line != null ? (
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{t("inventory.purchasing.approvalLine", "Your approval line")}</span>
                        <span className="font-mono"><bdi>{fmtMoney(line)}</bdi></span>
                      </div>
                    ) : null}
                    {po.submitted_at ? (
                      <p className="text-xs text-muted-foreground">
                        {stamped(t, "inventory.purchasing.submittedBy", "Submitted by {{name}} · {{when}}", po.submitted_by_name, fmtDateTime(po.submitted_at))}
                      </p>
                    ) : null}
                    {over > 0 ? (
                      <p className="text-sm">
                        {canApprove
                          ? t("inventory.purchasing.overLineBy", "Over your approval line by {{amount}}. It waits for you.", { amount: fmtMoney(over) })
                          : t("inventory.purchasing.overLineWaits", "Over the approval line by {{amount}}. It waits for an approver.", { amount: fmtMoney(over) })}
                      </p>
                    ) : null}
                  </section>
                ) : null}

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-xs text-muted-foreground">{t("inventory.purchasing.expectedAt", "Expected")}</div>
                    {po.expected_at ? (
                      lead != null && lead > 0
                        ? t("inventory.purchasing.expectedLead", "{{date}} ({{lead}} lead time)", {
                            date: fmtDate(po.expected_at),
                            lead: t("inventory.purchasing.days", { count: lead, defaultValue_one: "1 day", defaultValue_other: "{{count}} days" }),
                          })
                        : fmtDate(po.expected_at)
                    ) : "—"}
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">{t("inventory.purchasing.supplierRef", "Supplier's reference")}</div>
                    {po.supplier_ref || "—"}
                  </div>
                </div>

                <section>
                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("inventory.purchasing.item", "Item")}</TableHead>
                          <TableHead className="text-end">{t("inventory.purchasing.qtyOrdered", "Ordered")}</TableHead>
                          <TableHead className="text-end">{t("inventory.purchasing.alreadyReceived", "Already")}</TableHead>
                          <TableHead className="text-end">{t("inventory.purchasing.backorder", "Backorder")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {po.lines.map((l) => {
                          const back = poLineBackorder(l);
                          return (
                            <TableRow key={l.id}>
                              <TableCell className="font-medium">
                                {l.ingredient_name}
                                {(l.quantity_returned ?? 0) > 0 || (l.quantity_to_replace ?? 0) > 0 ? (
                                  <div className="text-xs font-normal text-muted-foreground">
                                    {(l.quantity_returned ?? 0) > 0
                                      ? `${t("inventory.purchasing.returned", "Returned")}: ${fmtNumber(l.quantity_returned)} ${l.purchase_unit}`
                                      : null}
                                    {(l.quantity_to_replace ?? 0) > 0
                                      ? ` ${t("inventory.purchasing.outcomeReplacement", "Replacement")}: ${fmtNumber(l.quantity_to_replace)} ${l.purchase_unit}`
                                      : null}
                                  </div>
                                ) : null}
                              </TableCell>
                              <TableCell className="text-end font-mono tabular"><bdi>{fmtNumber(l.quantity_ordered)}</bdi> {l.purchase_unit}</TableCell>
                              <TableCell className="text-end font-mono tabular"><bdi>{fmtNumber(l.quantity_received)}</bdi></TableCell>
                              <TableCell className="text-end font-mono tabular"><bdi>{fmtNumber(back)}</bdi></TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="mt-2 flex justify-between text-sm font-semibold">
                    <span>{t("inventory.purchasing.grandTotal", "Total")}</span>
                    <span className="font-mono"><bdi>{fmtMoney(total)}</bdi></span>
                  </div>
                </section>

                {po.alternative_group_id ? (
                  <section className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                    <span>{t("inventory.purchasing.alternatives", "Alternatives")}</span>
                    <Button variant="outline" size="sm" onClick={() => setCompareOpen(true)}>
                      <Scale className="size-4" />
                      {t("inventory.purchasing.compareAlternatives", "Compare quotes")}
                    </Button>
                  </section>
                ) : null}

                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">{t("inventory.purchasing.history", "History")}</h3>
                  <ol className="space-y-2 border-s ps-3 text-sm" data-testid="po-timeline">
                    {timeline.map((e, i) => (
                      <li key={`${e.at}-${i}`}>
                        <div>{e.text}</div>
                        <div className="text-xs text-muted-foreground"><bdi>{fmtDateTime(e.at)}</bdi></div>
                        {e.note ? <div className="text-xs">{e.note}</div> : null}
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            )}
          </ScrollArea>

          {po ? (
            <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
              {actions.includes("cancel") ? (
                <Button variant="ghost" disabled={busy} onClick={() => ask("cancel")}>
                  <XCircle className="size-4" />
                  {t("inventory.purchasing.cancel", "Cancel order")}
                </Button>
              ) : null}
              {actions.includes("return") ? (
                <Button variant="outline" onClick={() => setReturnOpen(true)}>
                  <Undo2 className="size-4" />
                  {t("inventory.purchasing.newReturn", "New return")}
                </Button>
              ) : null}
              {canCreate && (po.status === "draft" || po.status === "to_approve") ? (
                <Button variant="outline" onClick={() => ask("alternative")}>
                  <Copy className="size-4" />
                  {t("inventory.purchasing.addAlternative", "Add an alternative quote")}
                </Button>
              ) : null}
              {actions.includes("send") ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" disabled={busy}>
                      <SendHorizonal className="size-4" />
                      {isRfq(po.status) ? t("inventory.purchasing.sendRfq", "Send quote request") : t("inventory.purchasing.sendOrder", "Send order to the supplier")}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => ask("send_pdf")}>{t("inventory.purchasing.sendPdf", "Download PDF")}</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => ask("send_whatsapp")}>{t("inventory.purchasing.sendWhatsapp", "Share on WhatsApp")}</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
              {actions.includes("close_short") ? (
                <Button variant="outline" disabled={busy} onClick={() => ask("close_short")}>
                  {t("inventory.purchasing.closeShort", "Close short")}
                </Button>
              ) : null}
              {actions.includes("receive") ? (
                <Button variant="outline" onClick={() => ask("receive")}>
                  <PackageCheck className="size-4" />
                  {po.status === "partially_received" ? t("inventory.purchasing.receiveRemaining", "Receive remaining") : t("inventory.purchasing.receive", "Receive")}
                </Button>
              ) : null}
              {actions.includes("edit") ? (
                <Button variant="outline" onClick={() => ask("edit")}>
                  <Pencil className="size-4" />
                  {t("inventory.purchasing.editOrder", "Edit order")}
                </Button>
              ) : null}
              {actions.includes("reject") ? (
                <Button variant="outline" disabled={busy} onClick={() => ask("reject")}>
                  <X className="size-4" />
                  {t("inventory.purchasing.reject", "Send back with a note")}
                </Button>
              ) : null}
              {actions.includes("approve") ? (
                <Button loading={busy} onClick={() => ask("approve")}>
                  <Check className="size-4" />
                  {t("inventory.purchasing.approve", "Approve")}
                </Button>
              ) : null}
              {actions.includes("submit") ? (
                <Button loading={busy} onClick={() => ask("submit")}>
                  <SendHorizonal className="size-4" />
                  {po.approval_line != null && total > po.approval_line && !canApprove
                    ? t("inventory.purchasing.submitForApproval", "Submit for approval")
                    : t("inventory.purchasing.placeOrder", "Place order")}
                </Button>
              ) : null}
            </SheetFooter>
          ) : null}
        </SheetContent>
      </Sheet>
      <ReturnDialog open={returnOpen} onOpenChange={setReturnOpen} branchId={po?.branch_id ?? null} poId={po?.id ?? null} />
      <PoAlternativesDialog open={compareOpen} onOpenChange={setCompareOpen} poId={po?.id ?? null} canConfirm={canEdit} />
    </>
  );
}
