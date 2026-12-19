import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { completeProductionOrder, previewProductionOrder } from "@/data/api/generated/api";
import type { CompleteProductionRequest, ProductionOrder, ProductionPreview, ProductionWarning } from "@/data/api/generated/models";
import { getErrorMessage, isStaleRefusal } from "@/data/api/errors";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { fmtMoney, fmtNumber, fmtPercent, fmtTime } from "@/lib/format";
import { ltrIsolate } from "@/lib/phone";
import { inputEdits, invalidateFactory, unitLabel } from "./lib";

interface Props {
  order: ProductionOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (order: ProductionOrder) => void;
}

const num = (s: string): number => {
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/** The words of one warning, with its quantity in the item's unit. */
export function warningText(t: TFunction, w: ProductionWarning, unitOf: (id?: string | null) => string): string {
  const name = w.name ?? "";
  const qty = `${fmtNumber(w.qty ?? 0)} ${unitOf(w.org_ingredient_id)}`.trim();
  switch (w.code) {
    case "OVERUSE":
      return t("factory.complete.overuse", { name, qty, defaultValue: `${name}: ${qty} more than the recipe expects.` });
    case "UNDERUSE":
      return t("factory.complete.underuse", { name, qty, defaultValue: `${name}: ${qty} less than the recipe expects.` });
    case "COST_MISSING":
      return t("factory.complete.costMissing", { name, defaultValue: `${name} has no cost yet. The output is posted without a cost and the average cost is left as it is.` });
    default:
      return t("factory.complete.inputShort", { name, qty, defaultValue: `${name} is short by ${qty} at the factory. It will go below zero and be flagged.` });
  }
}

/**
 * Complete a production order: type the good and rejected counts and what was
 * really used, read the figures the server previews (nothing is posted by the
 * preview), then confirm. Short ingredients warn; they never block.
 */
export function CompleteDialog({ order, open, onOpenChange, onDone }: Props) {
  const { t } = useTranslation();
  const keys = useDialogAttemptKeys(open);
  const [good, setGood] = useState("");
  const [scrap, setScrap] = useState("");
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [shortfall, setShortfall] = useState(false);
  const [preview, setPreview] = useState<ProductionPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    if (!open) return;
    setGood(order.good_qty != null ? String(order.good_qty) : "");
    setScrap(order.scrap_qty != null ? String(order.scrap_qty) : "");
    setTyped({});
    setShortfall(false);
    setPreview(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, order.id]);

  const goodN = num(good);
  const scrapN = num(scrap);
  const edits = useMemo(() => inputEdits(order.inputs, typed), [order.inputs, typed]);
  const body = useMemo<CompleteProductionRequest>(
    () => ({ good_qty: goodN, scrap_qty: scrapN, inputs: edits.length ? edits : undefined, plan_shortfall: shortfall }),
    [goodN, scrapN, edits, shortfall],
  );

  // The preview follows good, rejected and used, a beat after the last keystroke.
  useEffect(() => {
    if (!open || !(goodN > 0)) {
      setPreview(null);
      return;
    }
    const mine = ++seq.current;
    const timer = setTimeout(() => {
      previewProductionOrder(order.id, body)
        .then((p) => { if (mine === seq.current) setPreview(p); })
        .catch(() => { if (mine === seq.current) setPreview(null); });
    }, 300);
    return () => clearTimeout(timer);
  }, [open, order.id, body, goodN]);

  const unitById = useMemo(() => new Map(order.inputs.map((i) => [i.org_ingredient_id, i.unit])), [order.inputs]);
  const unitOf = (id?: string | null) => unitLabel(t, (id && unitById.get(id)) || "");
  const varianceById = useMemo(() => new Map((preview?.inputs ?? []).map((r) => [r.org_ingredient_id, r])), [preview]);
  const unit = unitLabel(t, order.unit);
  const overuse = (preview?.warnings ?? []).filter((w) => w.code === "OVERUSE" || w.code === "UNDERUSE" || w.code === "INPUT_SHORT" || w.code === "BELOW_ZERO" || w.code === "COST_MISSING");

  const confirm = async () => {
    if (!(goodN > 0)) return;
    setBusy(true);
    try {
      const done = await completeProductionOrder(order.id, { ...body, client_ref: keys.keyFor({ id: order.id, ...body }) });
      keys.settle({ id: order.id, ...body });
      await invalidateFactory();
      toast.success(t("factory.complete.posted", { ref: ltrIsolate(done.order.reference), defaultValue: `${done.order.reference} posted` }));
      for (const w of done.warnings) toast.warning(warningText(t, w, unitOf));
      onDone(done.order);
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
      if (isStaleRefusal(e)) void invalidateFactory();
    } finally {
      setBusy(false);
    }
  };

  const planned = fmtNumber(order.planned_qty);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("factory.complete.title", { ref: ltrIsolate(order.reference), defaultValue: `Complete ${order.reference}` })}</DialogTitle>
          <DialogDescription>
            {t("factory.complete.intro", {
              product: order.output_name,
              planned: `${planned} ${unit}`,
              time: fmtTime(order.started?.at),
              defaultValue: `${order.output_name} · planned ${planned} ${unit}. Check the figures before anything is posted.`,
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pc-good">{t("factory.complete.good", "Good")}</Label>
              <div className="flex items-center gap-2">
                <Input id="pc-good" type="number" inputMode="decimal" min="0" step="0.001" value={good} onChange={(e) => setGood(e.target.value)} className="tabular" />
                <span className="whitespace-nowrap text-sm text-muted-foreground">{planned} {unit} {t("factory.complete.plannedLabel", "planned")}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pc-scrap">{t("factory.complete.rejected", "Rejected")}</Label>
              <div className="flex items-center gap-2">
                <Input id="pc-scrap" type="number" inputMode="decimal" min="0" step="0.001" value={scrap} onChange={(e) => setScrap(e.target.value)} className="tabular" />
                <span className="whitespace-nowrap text-sm text-muted-foreground">{unit}</span>
              </div>
            </div>
          </div>
          {!(goodN > 0) ? <p className="text-xs text-muted-foreground">{t("factory.complete.zeroOutput", "Enter how many good units were made. A batch with no good output cannot be completed; cancel it and record the loss as waste.")}</p> : null}

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="p-2 text-start font-medium">{t("factory.order.ingredient", "Ingredient")}</th>
                  <th className="p-2 text-end font-medium">{t("factory.complete.expected", "Expected")}</th>
                  <th className="p-2 text-end font-medium">{t("factory.complete.used", "Used")}</th>
                  <th className="p-2 text-end font-medium">{t("factory.complete.difference", "Difference")}</th>
                </tr>
              </thead>
              <tbody>
                {order.inputs.map((i) => {
                  const v = varianceById.get(i.org_ingredient_id);
                  const used = typed[i.org_ingredient_id] ?? String(i.actual_qty);
                  const expected = v?.expected_qty ?? i.expected_qty;
                  const diff = v?.variance ?? Math.round((num(used) - expected) * 1000) / 1000;
                  return (
                    <tr key={i.org_ingredient_id} className="border-t">
                      <td className="p-2">{i.name}</td>
                      <td className="tabular p-2 text-end">{fmtNumber(expected)} {unitLabel(t, i.unit)}</td>
                      <td className="p-2 text-end">
                        <Input
                          type="number" inputMode="decimal" min="0" step="0.001" value={used}
                          onChange={(e) => setTyped((p) => ({ ...p, [i.org_ingredient_id]: e.target.value }))}
                          className="tabular ms-auto h-8 w-28 text-end"
                          aria-label={`${i.name}: ${t("factory.complete.used", "Used")}`}
                        />
                      </td>
                      <td className="tabular p-2 text-end">{diff === 0 ? "0" : `${diff > 0 ? "+" : ""}${fmtNumber(diff)}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {preview ? (
            <>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.complete.batchCost", "Batch cost")}</dt><dd className="tabular">{fmtMoney(preview.total_cost)}</dd></div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{t("factory.complete.unitCost", { unit, defaultValue: `Cost per ${unit}` })}</dt>
                  <dd className="tabular">
                    {preview.unit_cost == null ? `— (${t("factory.reports.costMissing", "no cost")})` : fmtMoney(preview.unit_cost)}
                    <span className="ms-2 text-muted-foreground">{t("factory.complete.plannedLabel", "planned")} {fmtMoney(preview.planned_unit_cost)}</span>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{t("factory.complete.yield", "Yield")}</dt>
                  <dd className="tabular">{fmtPercent(preview.yield_ratio)}<span className="ms-2 text-muted-foreground">{fmtPercent(1)}</span></dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">
                {t("factory.complete.formula", {
                  ingredients: fmtMoney(preview.consumed_cost),
                  extra: fmtMoney(preview.extra_cost),
                  total: fmtMoney(preview.total_cost),
                  good: fmtNumber(preview.good_qty),
                  planned: fmtNumber(preview.planned_qty),
                  scrap: fmtNumber(preview.scrap_qty),
                  defaultValue: `Ingredients ${fmtMoney(preview.consumed_cost)} + extra ${fmtMoney(preview.extra_cost)} · ${fmtMoney(preview.total_cost)} ÷ ${fmtNumber(preview.good_qty)} good · ${fmtNumber(preview.good_qty)} good of ${fmtNumber(preview.planned_qty)} planned · ${fmtNumber(preview.scrap_qty)} rejected`,
                })}
              </p>
              {overuse.length ? (
                <ul className="space-y-1 rounded-lg bg-muted p-3 text-sm">
                  {overuse.map((w, k) => <li key={`${w.code}-${w.org_ingredient_id ?? k}`}>{warningText(t, w, unitOf)}</li>)}
                </ul>
              ) : (
                <p className="rounded-lg bg-muted p-3 text-sm">{t("factory.complete.noOveruse", { qty: `${planned} ${unit}`, defaultValue: `No overuse. Every ingredient matches what the recipe expects for ${planned} ${unit} made.` })}</p>
              )}
              {preview.shortfall_qty > 0 ? (
                <label className="flex items-start gap-2 text-sm">
                  <Checkbox checked={shortfall} onCheckedChange={(v) => setShortfall(v === true)} className="mt-0.5" />
                  <span>
                    {t("factory.complete.planShortfall", "Plan the shortfall as a new draft")}
                    <span className="block text-xs text-muted-foreground">{t("factory.complete.shortfallHint", { qty: `${fmtNumber(preview.shortfall_qty)} ${unit}`, defaultValue: `${fmtNumber(preview.shortfall_qty)} ${unit} short of the plan` })}</span>
                  </span>
                </label>
              ) : null}
            </>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("factory.complete.back", "Back")}</Button>
          <Button loading={busy} disabled={!(goodN > 0)} onClick={() => void confirm()}>{t("factory.complete.confirm", "Confirm and post")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
