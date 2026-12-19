import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Ban, CheckCheck, Pencil, Play, Printer, RotateCcw, Save, X } from "lucide-react";

import { Combobox } from "@/components/app/combobox";
import { useConfirm } from "@/components/app/confirm-dialog";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  cancelProductionOrder, startProductionOrder, updateProductionOrder, useGetProductionOrder, useListBranchStock,
} from "@/data/api/generated/api";
import type { ProductionOrder, ProductionStamp } from "@/data/api/generated/models";
import { customInstance } from "@/data/api/custom-instance";
import { getErrorMessage, isStaleRefusal } from "@/data/api/errors";
import { useAuthzAt } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { downloadBlob } from "@/lib/download";
import { fmtDate, fmtDateTime, fmtMoney, fmtNumber } from "@/lib/format";
import { ltrIsolate } from "@/lib/phone";
import { CompleteDialog } from "./complete-dialog";
import { ORDER_TONES, inputEdits, invalidateFactory, orderStatusLabel, parseQty, shortBy, unitLabel } from "./lib";
import { PostingSummary } from "./posting-summary";
import { VoidDialog } from "./void-dialog";

interface Props {
  orderId: string | null;
  onOpenChange: (open: boolean) => void;
  /** Today's date on the shop's clock (`YYYY-MM-DD`), for the "due today" tag. */
  today: string;
}

const danger = "text-[color-mix(in_oklab,var(--color-destructive)_50%,var(--color-foreground))]";

/** One production order: draft to start, in progress to complete, done to read, print and void. */
export function OrderDrawer({ orderId, onOpenChange, today }: Props) {
  const { i18n } = useTranslation();
  // The same rule as the order and transfer sheets: the drawer opens from the reading end.
  const side = i18n.dir() === "rtl" ? "left" : "right";
  const q = useGetProductionOrder(orderId ?? "", { query: { enabled: !!orderId } });
  const order = orderId ? q.data : undefined;
  return (
    <Sheet open={!!orderId} onOpenChange={onOpenChange}>
      <SheetContent side={side} className="flex w-full flex-col gap-0 sm:max-w-xl">
        {order ? <OrderBody order={order} today={today} /> : (
          <SheetHeader><SheetTitle className="sr-only">{i18n.t("factory.orders.title", "Production orders")}</SheetTitle></SheetHeader>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Stamp({ label, detail, s }: { label: string; detail?: string; s?: ProductionStamp | null }) {
  if (!s) return null;
  return (
    <li className="space-y-0.5 text-sm">
      <div className="flex justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="text-end text-muted-foreground">{s.by_name} · {fmtDateTime(s.at)}</span>
      </div>
      {detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
    </li>
  );
}

function OrderBody({ order, today }: { order: ProductionOrder; today: string }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const at = useAuthzAt(order.branch_id);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState<{ id: string; name: string; unit: string }[]>([]);
  const [copies, setCopies] = useState("");

  const open = order.status === "draft" || order.status === "in_progress";
  const stock = useListBranchStock(order.branch_id, undefined, { query: { enabled: order.status === "in_progress" } });
  const stockOptions = useMemo(
    () => (stock.data ?? [])
      .filter((s) => !order.inputs.some((i) => i.org_ingredient_id === s.org_ingredient_id) && !extra.some((e) => e.id === s.org_ingredient_id) && s.org_ingredient_id !== order.output_item_id)
      .map((s) => ({ value: s.org_ingredient_id, label: s.ingredient_name, hint: `${fmtNumber(s.on_hand)} ${unitLabel(t, s.unit)}` })),
    [stock.data, order.inputs, order.output_item_id, extra, t],
  );
  const unitOfStock = (id: string) => (stock.data ?? []).find((s) => s.org_ingredient_id === id);

  useEffect(() => { setTyped({}); setExtra([]); }, [order.id, order.status]);

  const edits = useMemo(
    () => [
      ...inputEdits(order.inputs, typed),
      ...extra.flatMap((e) => { const n = parseQty(typed[e.id] ?? ""); return n ? [{ org_ingredient_id: e.id, actual_qty: n }] : []; }),
    ],
    [order.inputs, typed, extra],
  );

  const act = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await fn();
      await invalidateFactory();
      if (done) toast.success(done);
      return true;
    } catch (e) {
      toast.error(getErrorMessage(e));
      if (isStaleRefusal(e)) void invalidateFactory();
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveInputs = () => act(() => updateProductionOrder(order.id, { inputs: edits }), t("common.saved", "Saved"));

  const onCancel = async () => {
    if (await confirm({
      title: t("factory.order.cancelOrder", "Cancel order"),
      description: t("factory.order.cancelConfirm", { ref: ltrIsolate(order.reference), defaultValue: `Cancel ${order.reference}? Nothing has been posted, so no stock changes.` }),
      confirmLabel: t("factory.order.cancelOrder", "Cancel order"),
      destructive: true,
    })) await act(() => cancelProductionOrder(order.id, {}), t("factory.status.cancelled", "Cancelled"));
  };

  const onComplete = async () => {
    // What was typed is saved first, so the figures the dialog previews are the ones on the order.
    if (edits.length && !(await saveInputs())) return;
    setCompleting(true);
  };

  const printLabels = async () => {
    setBusy(true);
    try {
      const n = parseQty(copies);
      const pdf = await customInstance<Blob>({
        url: `/production/orders/${order.id}/labels`,
        method: "GET",
        params: { lang: document.documentElement.lang === "ar" ? "ar" : "en", copies: n ? Math.min(500, Math.ceil(n)) : undefined },
        responseType: "blob",
      });
      downloadBlob(new Blob([pdf], { type: "application/pdf" }), `${order.reference}-labels.pdf`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const unit = unitLabel(t, order.unit);
  const batches = order.bom_output_qty > 0 ? Math.round((order.planned_qty / order.bom_output_qty) * 1000) / 1000 : 1;
  const dueToday = open && (!order.due_date || order.due_date <= today);
  const canVoid = order.status === "done" && at.can(Cap.productionOrdersVoid) && !!order.void_until && Date.parse(order.void_until) > Date.now();
  const canEdit = at.can(Cap.productionOrdersEdit);

  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          <span dir="ltr" className="font-mono">{order.reference}</span>
          <StatusPill popOn={order.status} tone={ORDER_TONES[order.status] ?? "neutral"}>{orderStatusLabel(t, order.status)}</StatusPill>
        </SheetTitle>
        <SheetDescription>
          {t("factory.order.summary", { location: order.branch_name, product: order.output_name, qty: `${fmtNumber(order.planned_qty)} ${unit}`, defaultValue: `${order.branch_name} · ${order.output_name} · ${fmtNumber(order.planned_qty)} ${unit}` })}
          {dueToday ? ` · ${t("factory.order.dueTodaySuffix", "due today")}` : order.due_date ? ` · ${fmtDate(order.due_date)}` : ""}
        </SheetDescription>
      </SheetHeader>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-4 p-4">
          {open ? (
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>{t("factory.order.filledFrom", {
                version: order.bom_version,
                batches: t("factory.batchOf", { count: batches, qty: `${fmtNumber(order.bom_output_qty)} ${unit}`, defaultValue: `${batches} batch of ${fmtNumber(order.bom_output_qty)} ${unit}` }),
                defaultValue: `Filled in from recipe version ${order.bom_version}.`,
              })}</p>
              <p>{t("factory.order.frozen", { version: order.bom_version, defaultValue: `Recipe version ${order.bom_version} is frozen on this order. Type what was really used.` })}</p>
            </div>
          ) : null}

          {open ? (
            <>
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="p-2 text-start font-medium">{t("factory.order.ingredient", "Ingredient")}</th>
                      <th className="p-2 text-end font-medium">{order.status === "draft" ? t("factory.order.needed", "Needed") : t("factory.order.used", "Used")}</th>
                      <th className="p-2 text-end font-medium">{t("factory.order.value", "Value")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.inputs.map((i) => {
                      const short = i.short ?? shortBy(i.actual_qty, i.on_hand);
                      const used = typed[i.org_ingredient_id] ?? String(i.actual_qty);
                      return (
                        <tr key={i.org_ingredient_id} className="border-t align-top">
                          <td className="p-2">
                            {i.name}
                            {!i.from_bom ? <span className="ms-1 text-xs text-muted-foreground">({t("factory.order.added", "Added")})</span> : null}
                            {i.on_hand != null ? (
                              <span className={`block text-xs ${short > 0 ? danger : "text-muted-foreground"}`}>
                                {t("factory.order.onHandLine", { qty: `${fmtNumber(i.on_hand)} ${unitLabel(t, i.unit)}`, defaultValue: `On hand: ${fmtNumber(i.on_hand)} ${unitLabel(t, i.unit)}` })}
                                {short > 0 ? ` · ${t("factory.order.shortLine", { qty: `${fmtNumber(short)} ${unitLabel(t, i.unit)}`, defaultValue: `short ${fmtNumber(short)} ${unitLabel(t, i.unit)}` })}` : ""}
                              </span>
                            ) : null}
                          </td>
                          <td className="p-2 text-end">
                            {order.status === "in_progress" && canEdit ? (
                              <span className="inline-flex items-center gap-1">
                                <Input
                                  type="number" inputMode="decimal" min="0" step="0.001" value={used}
                                  onChange={(e) => setTyped((p) => ({ ...p, [i.org_ingredient_id]: e.target.value }))}
                                  className="tabular h-8 w-24 text-end" aria-label={`${i.name}: ${t("factory.order.used", "Used")}`}
                                />
                                <span className="text-xs text-muted-foreground">{unitLabel(t, i.unit)}</span>
                              </span>
                            ) : (
                              <span className="tabular">{fmtNumber(i.actual_qty)} {unitLabel(t, i.unit)}</span>
                            )}
                          </td>
                          <td className="tabular p-2 text-end">{fmtMoney(i.value)}</td>
                        </tr>
                      );
                    })}
                    {extra.map((e) => (
                      <tr key={e.id} className="border-t">
                        <td className="p-2">{e.name} <span className="text-xs text-muted-foreground">({t("factory.order.added", "Added")})</span></td>
                        <td className="p-2 text-end">
                          <span className="inline-flex items-center gap-1">
                            <Input type="number" inputMode="decimal" min="0" step="0.001" value={typed[e.id] ?? ""} onChange={(ev) => setTyped((p) => ({ ...p, [e.id]: ev.target.value }))} className="tabular h-8 w-24 text-end" aria-label={`${e.name}: ${t("factory.order.used", "Used")}`} />
                            <span className="text-xs text-muted-foreground">{unitLabel(t, e.unit)}</span>
                          </span>
                        </td>
                        <td className="p-2 text-end">
                          <Button variant="ghost" size="icon-sm" onClick={() => setExtra((p) => p.filter((x) => x.id !== e.id))} aria-label={t("common.remove", "Remove")}><X className="size-4" /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {order.status === "in_progress" && canEdit ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-48 flex-1">
                    <Combobox
                      options={stockOptions}
                      value={null}
                      onChange={(id) => { const s = unitOfStock(id); if (s) setExtra((p) => [...p, { id, name: s.ingredient_name, unit: s.unit }]); }}
                      placeholder={t("factory.order.addInput", "Add an ingredient")}
                    />
                  </div>
                  <Button variant="outline" size="sm" disabled={busy || !edits.length} onClick={() => void saveInputs()}>
                    <Save className="size-4" /> {t("common.save", "Save")}
                  </Button>
                </div>
              ) : null}

              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.order.ingredients", "Ingredients")}</dt><dd className="tabular">{fmtMoney(order.inputs.some((i) => i.value == null) ? null : order.inputs.reduce((s, i) => s + (i.value ?? 0), 0))}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.order.extraCost", "Extra cost (gas and labour)")}</dt><dd className="tabular">{fmtMoney(Math.round((order.extra_cost_per_batch * order.planned_qty) / (order.bom_output_qty || 1)))}</dd></div>
                <div className="flex justify-between font-medium"><dt>{t("factory.order.plannedBatchCost", "Planned batch cost")}</dt><dd className="tabular">{fmtMoney(order.planned_batch_cost)}</dd></div>
              </dl>
            </>
          ) : null}

          {order.status === "done" ? (
            <>
              <PostingSummary order={order} />
              {order.made_on || order.expires_on ? (
                <p className="text-xs text-muted-foreground">
                  {order.made_on ? t("factory.today.madeOn", { date: fmtDate(order.made_on), defaultValue: `made ${fmtDate(order.made_on)}` }) : ""}
                  {order.expires_on ? ` · ${t("factory.today.useBy", { date: fmtDate(order.expires_on), defaultValue: `use by ${fmtDate(order.expires_on)}` })}` : ""}
                </p>
              ) : null}
              {canVoid ? <p className="text-xs text-muted-foreground">{t("factory.order.voidUntil", { time: fmtDateTime(order.void_until), defaultValue: `Can be voided until ${fmtDateTime(order.void_until)}` })}</p> : null}
            </>
          ) : null}

          {order.note ? <p className="whitespace-pre-line text-sm">{order.note}</p> : null}
          {order.void_note ? <p className="whitespace-pre-line text-sm text-muted-foreground">{order.void_note}</p> : null}

          <ul className="space-y-2 border-t pt-3">
            <Stamp label={t("factory.order.timeline.created", "Created for factory stock")} detail={t("factory.order.timeline.createdDetail", { qty: fmtNumber(order.planned_qty), product: order.output_name, defaultValue: `${fmtNumber(order.planned_qty)} ${order.output_name} · no request needed` })} s={order.created} />
            <Stamp label={t("factory.order.timeline.started", "Started")} detail={t("factory.order.timeline.startedDetail", "Recipe frozen on the order")} s={order.started} />
            <Stamp label={t("factory.order.timeline.completed", "Completed and posted")} s={order.completed} />
            <Stamp label={t("factory.order.timeline.cancelled", "Cancelled")} s={order.cancelled} />
            <Stamp label={t("factory.order.timeline.voided", "Voided")} s={order.voided} />
          </ul>
        </div>
      </ScrollArea>

      <SheetFooter className="flex-row flex-wrap items-center justify-end gap-2 border-t">
        {open && canEdit ? (
          <Button variant="ghost" disabled={busy} onClick={() => void onCancel()}><Ban className="size-4" />{t("factory.order.cancelOrder", "Cancel order")}</Button>
        ) : null}
        {order.status === "draft" && canEdit ? (
          <>
            <Button variant="outline" disabled={busy} onClick={() => setEditing(true)}><Pencil className="size-4" />{t("factory.order.edit", "Edit")}</Button>
            <Button loading={busy} onClick={() => void act(() => startProductionOrder(order.id, {}), t("factory.status.in_progress", "In progress"))}><Play className="size-4" />{t("factory.order.start", "Start")}</Button>
          </>
        ) : null}
        {order.status === "in_progress" && at.can(Cap.productionOrdersComplete) ? (
          <Button disabled={busy} onClick={() => void onComplete()}><CheckCheck className="size-4" />{t("factory.order.complete", "Complete")}</Button>
        ) : null}
        {order.status === "done" ? (
          <>
            {canVoid ? <Button variant="outline" disabled={busy} onClick={() => setVoiding(true)}><RotateCcw className="size-4" />{t("factory.order.void", "Void")}</Button> : null}
            <Input type="number" inputMode="numeric" min="1" max="500" value={copies} onChange={(e) => setCopies(e.target.value)} className="tabular h-9 w-28" placeholder={t("factory.labels.copies", "Copies")} aria-label={t("factory.labels.copies", "Copies")} />
            <Button loading={busy} onClick={() => void printLabels()}><Printer className="size-4" />{t("factory.order.printLabels", "Print batch labels")}</Button>
          </>
        ) : null}
      </SheetFooter>

      <EditDialog order={order} open={editing} onOpenChange={setEditing} />
      {order.status === "in_progress" ? <CompleteDialog order={order} open={completing} onOpenChange={setCompleting} onDone={() => undefined} /> : null}
      {order.status === "done" ? <VoidDialog order={order} open={voiding} onOpenChange={setVoiding} onDone={() => undefined} /> : null}
    </>
  );
}

/** A draft's planned quantity, due date and note. Changing the quantity re-scales its inputs. */
function EditDialog({ order, open, onOpenChange }: { order: ProductionOrder; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const [qty, setQty] = useState("");
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setQty(String(order.planned_qty));
    setDue(order.due_date ?? "");
    setNote(order.note ?? "");
  }, [open, order]);
  const planned = parseQty(qty);

  const save = async () => {
    if (!planned) return;
    setBusy(true);
    try {
      await updateProductionOrder(order.id, { planned_qty: planned, due_date: due || null, note: note.trim() || null });
      await invalidateFactory();
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
      if (isStaleRefusal(e)) void invalidateFactory();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{t("factory.order.edit", "Edit")} <bdi>{order.reference}</bdi></DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pe-qty">{t("factory.create.quantity", "Quantity")}</Label>
              <Input id="pe-qty" type="number" inputMode="decimal" min="0" step="0.001" value={qty} onChange={(e) => setQty(e.target.value)} className="tabular" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pe-due">{t("factory.create.due", "Due")}</Label>
              <Input id="pe-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("factory.create.note", "Note")}</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!planned} onClick={() => void save()}>{t("common.save", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
