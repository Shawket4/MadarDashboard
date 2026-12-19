import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { StatusPill } from "@/components/app/status-pill";
import { EmptyState } from "@/components/app/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listPoReceipts, receivePurchaseOrder, useGetPurchaseOrder } from "@/data/api/generated/api";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { egpToPiastres, fmtDateTime, fmtMoney, fmtNumber, piastresToEgp } from "@/lib/format";
import type { GoodsReceipt } from "@/data/api/generated/models";
import { useStagger } from "@/lib/motion";
import { deliveryCost, formatUnitCost, invalidateInventory, poLineBackorder } from "./lib";
import { ArchivedBadge, useArchivedIngredientIds } from "./archive";
import { useOrgId } from "@/hooks/use-org-id";
import { useOrgModules } from "@/hooks/use-org-modules";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  poId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Receive a PO — supports partial multi-shipment (the PO stays open for the rest). */
export function ReceiveDialog({ poId, open, onOpenChange }: Props) {
  // One client_ref per delivery across retries: Save again after an answer that
  // never came is the same delivery, never received twice (sweep T4).
  const keys = useDialogAttemptKeys(open);
  const { t } = useTranslation();
  const authz = useAuthz();
  const archivedIds = useArchivedIngredientIds(useOrgId());
  const po = useGetPurchaseOrder(poId ?? "", { query: { enabled: open && !!poId } });
  // Data landing after the skeleton rows: the lines arrive (before anyone types in them).
  const linesRef = useRef<HTMLTableSectionElement>(null);
  useStagger(linesRef, { selector: ":scope > tr", when: !po.isLoading });
  const [receiving, setReceiving] = useState<Record<string, string>>({});
  // The ACTUAL invoice total (EGP) for what arrived, per line; blank = the
  // ordered total, pro rata (the server does the same sum).
  const [lineTotals, setLineTotals] = useState<Record<string, string>>({});
  const [receipts, setReceipts] = useState<GoodsReceipt[]>([]);
  const [loadingReceipts, setLoadingReceipts] = useState(false);
  const [activeTab, setActiveTab] = useState("receive");
  const [busy, setBusy] = useState(false);
  // Payables on: the supplier's delivery note, and (an approver only) accepting more than was ordered.
  const payables = useOrgModules().includes("payables");
  const canApprove = authz.can(Cap.purchasingOrdersApprove);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [acceptOver, setAcceptOver] = useState<Record<string, boolean>>({});
  const [overNote, setOverNote] = useState("");

  useEffect(() => {
    if (open && po.data) {
      setDeliveryNote("");
      setAcceptOver({});
      setOverNote("");
      const init: Record<string, string> = {};
      for (const l of po.data.lines) {
        const remaining = l.quantity_ordered - l.quantity_received;
        init[l.id] = remaining > 0 ? String(remaining) : "";
      }
      setReceiving(init);
      setLineTotals({});
      setActiveTab("receive");
    }
  }, [open, po.data]);

  useEffect(() => {
    if (open && activeTab === "history" && poId) {
      setLoadingReceipts(true);
      listPoReceipts(poId)
        .then(setReceipts)
        .catch(() => setReceipts([]))
        .finally(() => setLoadingReceipts(false));
    }
  }, [open, activeTab, poId]);

  /** Typed more than is left on the line. */
  const isOver = (l: { id: string; quantity_ordered: number; quantity_received: number; quantity_to_replace?: number | null }) => {
    const qty = parseFloat(receiving[l.id] ?? "");
    return Number.isFinite(qty) && qty > poLineBackorder(l) + 1e-9;
  };
  const overLines = payables ? (po.data?.lines ?? []).filter(isOver) : [];
  // Without the approve cap (or payables) an over-receipt is what it always was: the server decides.
  const overHeld = payables && canApprove && overLines.some((l) => !acceptOver[l.id]);
  const overNeedsNote = overLines.some((l) => acceptOver[l.id]) && !overNote.trim();

  const submit = async () => {
    if (!poId || !po.data) return;
    if (overHeld || overNeedsNote) return;
    const lines = po.data.lines
      .map((l) => {
        const qty = parseFloat(receiving[l.id] ?? "");
        if (!Number.isFinite(qty) || qty <= 0) return null;
        const raw = lineTotals[l.id]?.trim();
        const egp = raw ? parseFloat(raw) : Number.NaN;
        const line_cost = Number.isFinite(egp) && egp >= 0 ? egpToPiastres(egp) : null;
        return {
          line_id: l.id, quantity_received: qty, line_cost, unit_cost: null,
          ...(payables && acceptOver[l.id] ? { accept_over: true } : {}),
        };
      })
      .filter((l): l is NonNullable<typeof l> => l !== null);
    if (lines.length === 0) return;
    setBusy(true);
    try {
      const extra = payables
        ? {
            ...(deliveryNote.trim() ? { delivery_note_ref: deliveryNote.trim() } : {}),
            ...(lines.some((l) => "accept_over" in l) ? { over_note: overNote.trim() } : {}),
          }
        : {};
      await receivePurchaseOrder(poId, { lines, ...extra, client_ref: keys.keyFor({ poId, lines, extra }) });
      keys.settle({ poId, lines, extra });
      await invalidateInventory();
      toast.success(t("inventory.purchasing.receive", "Receive"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  // Nothing to receive on a closed order, nor for someone without
  // purchasing.orders.edit (purchase_orders:update): this dialog is also
  // "View order", and they see it read-only.
  const canReceive = authz.can(Cap.purchasingOrdersEdit);
  const cannotReceive = po.data?.status === "received" || po.data?.status === "cancelled" || !canReceive;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("inventory.purchasing.receiveTitle", "Receive order")}{po.data?.supplier_name ? ` · ${po.data.supplier_name}` : ""}</DialogTitle>
          <DialogDescription>{t("inventory.purchasing.partialHint", "Receive what arrived — the order stays open for the rest.")}</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="receive">{t("inventory.purchasing.receive", "Receive")}</TabsTrigger>
            <TabsTrigger value="history">{t("inventory.purchasing.deliveryHistory", "Delivery history")}</TabsTrigger>
          </TabsList>

          <TabsContent value="receive">
            {payables && !cannotReceive ? (
              <div className="mb-3 space-y-1.5">
                <p className="text-sm text-muted-foreground">{t("inventory.purchasing.countTruck", "Count what the truck brought.")}</p>
                <Label htmlFor="po-delivery-note">{t("inventory.purchasing.deliveryNote", "Delivery note")}</Label>
                <Input id="po-delivery-note" value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)} className="h-8" />
              </div>
            ) : null}
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("inventory.catalog.name", "Name")}</TableHead>
                    <TableHead className="text-end">{t("inventory.purchasing.qtyOrdered", "Ordered")}</TableHead>
                    <TableHead className="text-end">{t("inventory.purchasing.alreadyReceived", "Already")}</TableHead>
                    <TableHead className="text-end">{t("inventory.purchasing.remaining", "Remaining")}</TableHead>
                    <TableHead className="text-end">{t("inventory.purchasing.receiving", "Receiving")}</TableHead>
                    <TableHead className="text-end">{t("inventory.purchasing.invoiceTotal", "Invoice total (EGP)")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody ref={linesRef}>
                  {po.isLoading ? Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell>
                    </TableRow>
                  )) : null}
                  {(po.data?.lines ?? []).map((l) => {
                    const remaining = l.quantity_ordered - l.quantity_received;
                    const arriving = parseFloat(receiving[l.id] ?? "");
                    // What the order says this much costs: the line total, pro rata (the server's sum for a blank total).
                    const expected =
                      Number.isFinite(arriving) && arriving > 0 ? deliveryCost(arriving, null, null, l.line_cost, l.quantity_ordered) : null;
                    return (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium">
                          <span className="flex flex-wrap items-center gap-2">{l.ingredient_name}{archivedIds.has(l.org_ingredient_id) ? <ArchivedBadge /> : null}</span>
                        </TableCell>
                        <TableCell className="text-end font-mono tabular"><bdi>{fmtNumber(l.quantity_ordered)}</bdi> {l.purchase_unit}</TableCell>
                        <TableCell className="text-end font-mono tabular"><bdi>{fmtNumber(l.quantity_received)}</bdi></TableCell>
                        <TableCell className="text-end font-mono tabular"><bdi>{fmtNumber(remaining)}</bdi></TableCell>
                        <TableCell className="text-end">
                          <Input
                            type="number" min="0" step="0.0001"
                            value={receiving[l.id] ?? ""}
                            onChange={(e) => setReceiving((prev) => ({ ...prev, [l.id]: e.target.value }))}
                            disabled={remaining <= 0 || cannotReceive}
                            className="ms-auto h-8 w-24 tabular"
                          />
                          {payables && Number.isFinite(arriving) && arriving > 0 && arriving < remaining ? (
                            <p className="mt-1 text-xs text-muted-foreground" data-testid="po-arrived-of">
                              {t("inventory.purchasing.arrivedOf", "{{received}} of {{ordered}} arrived · {{left}} stay on backorder", {
                                received: fmtNumber(arriving), ordered: fmtNumber(remaining), left: fmtNumber(remaining - arriving),
                              })}
                            </p>
                          ) : null}
                          {payables && canApprove && isOver(l) ? (
                            <label className="mt-1 flex items-center justify-end gap-2 text-xs">
                              <Switch
                                checked={!!acceptOver[l.id]}
                                onCheckedChange={(v) => setAcceptOver((prev) => ({ ...prev, [l.id]: v }))}
                                aria-label={t("inventory.purchasing.acceptOver", "Accept the extra")}
                              />
                              {t("inventory.purchasing.acceptOver", "Accept the extra")}
                            </label>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-end">
                          <Input
                            type="number" min="0" step="0.01" inputMode="decimal"
                            placeholder={expected != null ? piastresToEgp(expected).toFixed(2) : "—"}
                            value={lineTotals[l.id] ?? ""}
                            onChange={(e) => setLineTotals((prev) => ({ ...prev, [l.id]: e.target.value }))}
                            disabled={remaining <= 0 || cannotReceive}
                            className="ms-auto h-8 w-28 tabular"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {overLines.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                <p className="text-sm text-muted-foreground">{t("inventory.purchasing.acceptOverHint", "More arrived than was ordered. An approver can accept it with a note.")}</p>
                {canApprove && overLines.some((l) => acceptOver[l.id]) ? (
                  <>
                    <Label htmlFor="po-over-note">{t("inventory.purchasing.overNote", "Why accept the extra?")}</Label>
                    <Textarea id="po-over-note" rows={2} value={overNote} onChange={(e) => setOverNote(e.target.value)} />
                  </>
                ) : null}
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="history">
            {loadingReceipts ? (
              <div className="space-y-3 py-2">{Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="space-y-2 rounded-lg border p-3">
                  <div className="flex justify-between"><Skeleton className="h-4 w-36" /><Skeleton className="h-4 w-20" /></div>
                  <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" />
                </div>
              ))}</div>
            ) : receipts.length === 0 ? (
              <EmptyState className="py-8" title={t("inventory.purchasing.noDeliveries", "No deliveries recorded yet.")} />
            ) : (
              <div className="space-y-3">
                {receipts.map((r) => (
                  <div key={r.id} className="rounded-lg border">
                    <div className="flex items-center justify-between border-b px-3 py-2 text-sm">
                      <div className="flex items-center gap-2">
                        <bdi className="tabular font-medium">{fmtDateTime(r.received_at)}</bdi>
                        {r.is_return ? <StatusPill tone="danger" size="sm">{t("inventory.purchasing.return", "Return")}</StatusPill> : null}
                        {r.delivery_note_ref ? <span className="text-xs text-muted-foreground">{t("inventory.purchasing.deliveryNote", "Delivery note")}: {r.delivery_note_ref}</span> : null}
                      </div>
                      <span className="text-muted-foreground">{r.received_by_name ?? r.received_by}</span>
                    </div>
                    <Table>
                      <TableBody>
                        {r.lines.map((l) => (
                          <TableRow key={l.id}>
                            <TableCell>
                              <span className="flex flex-wrap items-center gap-2">{l.ingredient_name}{archivedIds.has(l.org_ingredient_id) ? <ArchivedBadge /> : null}</span>
                            </TableCell>
                            <TableCell className="text-end font-mono tabular"><bdi>{fmtNumber(l.quantity, { signDisplay: "exceptZero" })}</bdi></TableCell>
                            <TableCell className="text-end font-mono tabular"><bdi>{l.line_cost != null ? fmtMoney(l.line_cost) : "—"}</bdi></TableCell>
                            <TableCell className="text-end font-mono tabular text-muted-foreground">
                              <bdi>
                                {(l.unit_cost_exact ?? l.unit_cost) != null ? formatUnitCost((l.unit_cost_exact ?? l.unit_cost) as number) : "—"}
                              </bdi>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          {!cannotReceive ? (
            <Button loading={busy} disabled={po.isLoading || overHeld || overNeedsNote} onClick={() => void submit()}>{t("inventory.purchasing.receive", "Receive")}</Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
