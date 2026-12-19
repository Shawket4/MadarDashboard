import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, ShoppingBag, X } from "lucide-react";

import { Combobox } from "@/components/app/combobox";
import { useConfirm } from "@/components/app/confirm-dialog";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import {
  createProductionBom, createProductionBomVersion, updateProductionBom, updateProductionItem, useListBranchStock, useListCatalog,
  useListProductionBoms,
} from "@/data/api/generated/api";
import type { BomLineInput, ProductionBom, ProductionProduct } from "@/data/api/generated/models";
import { getErrorMessage, isStaleRefusal } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { isPickable } from "@/features/inventory/archive";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { costPiastresToEgpText, fmtMoney, fmtNumber } from "@/lib/format";
import { egpToWholePiastres, invalidateFactory, parseQty, roundHalfAway, unitLabel } from "./lib";
import { SellDialog } from "./sell-dialog";

interface Props {
  /** The product being edited; null = closed. A product with `versions: 0` gets its first recipe. */
  product: ProductionProduct | null;
  orgId: string | null;
  /** The factory location the costs are read at. */
  factoryId: string | null;
  onOpenChange: (open: boolean) => void;
}

/** A product's recipe: edit the active version into a new one, see old versions, make one active. */
export function BomEditor({ product, orgId, factoryId, onOpenChange }: Props) {
  const { i18n } = useTranslation();
  const side = i18n.dir() === "rtl" ? "left" : "right";
  const boms = useListProductionBoms(
    orgId ?? "",
    { output_item_id: product?.org_ingredient_id, include_inactive: true, branch_id: factoryId ?? undefined },
    { query: { enabled: !!orgId && !!product && (product.versions ?? 0) > 0 } },
  );
  const versions = useMemo(() => [...(boms.data ?? [])].sort((a, b) => b.version - a.version), [boms.data]);
  const shown = versions.find((v) => v.is_active) ?? versions[0] ?? null;
  const ready = !!product && ((product.versions ?? 0) === 0 || !boms.isLoading);
  return (
    <Sheet open={!!product} onOpenChange={onOpenChange}>
      <SheetContent side={side} className="flex w-full flex-col gap-0 sm:max-w-2xl">
        {product && ready ? (
          <BomForm key={`${product.org_ingredient_id}:${shown?.id ?? "new"}`} product={product} versions={versions} shown={shown} orgId={orgId} factoryId={factoryId} onClose={() => onOpenChange(false)} />
        ) : (
          <SheetHeader><SheetTitle className="sr-only">{product?.name}</SheetTitle></SheetHeader>
        )}
      </SheetContent>
    </Sheet>
  );
}

interface LineState {
  key: number;
  id: string | null;
  name: string;
  unit: string;
  qty: string;
  /** Piastres per base unit as the BOM read it. */
  bomCost: number | null;
}

let lineKey = 0;

function BomForm({ product, versions, shown, orgId, factoryId, onClose }: {
  product: ProductionProduct; versions: ProductionBom[]; shown: ProductionBom | null; orgId: string | null; factoryId: string | null; onClose: () => void;
}) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { can } = useAuthz();
  const canEdit = can(Cap.productionBomsEdit);
  const keys = useDialogAttemptKeys(true);
  const [outQty, setOutQty] = useState(shown ? String(shown.output_qty) : "");
  const [extra, setExtra] = useState(shown ? costPiastresToEgpText(shown.extra_cost_per_batch) : "0");
  const [shelf, setShelf] = useState(product.shelf_life_days ? String(product.shelf_life_days) : "");
  const [lines, setLines] = useState<LineState[]>(
    (shown?.lines ?? []).map((l) => ({ key: ++lineKey, id: l.org_ingredient_id, name: l.name, unit: l.unit, qty: String(l.quantity), bomCost: l.unit_cost ?? null })),
  );
  const [busy, setBusy] = useState(false);
  const [selling, setSelling] = useState(false);

  const catalog = useListCatalog(orgId ?? "", undefined, { query: { enabled: !!orgId } });
  const stock = useListBranchStock(factoryId ?? "", undefined, { query: { enabled: !!factoryId } });
  const costAt = useMemo(() => new Map((stock.data ?? []).map((s) => [s.org_ingredient_id, s.cost_per_unit ?? null])), [stock.data]);
  const catalogById = useMemo(() => new Map((catalog.data ?? []).map((c) => [c.id, c])), [catalog.data]);
  const costOf = (l: LineState): number | null => costAt.get(l.id ?? "") ?? l.bomCost ?? catalogById.get(l.id ?? "")?.cost_per_unit ?? null;

  const options = useMemo(
    () => (catalog.data ?? [])
      .filter((c) => isPickable(c) && c.id !== product.org_ingredient_id && !lines.some((l) => l.id === c.id))
      .map((c) => ({ value: c.id, label: c.name, keywords: c.category_name, hint: unitLabel(t, c.unit) })),
    [catalog.data, lines, product.org_ingredient_id, t],
  );

  const outN = parseQty(outQty);
  const extraP = egpToWholePiastres(extra);
  const shelfN = shelf.trim() === "" ? null : Math.round(Number(shelf));
  const lineCosts = lines.map((l) => { const q = parseQty(l.qty); const c = costOf(l); return q == null || c == null ? null : Math.round(q * c); });
  const costMissing = lineCosts.some((c) => c == null);
  const ingredients = costMissing ? null : lineCosts.reduce<number>((s, c) => s + (c ?? 0), 0);
  const batch = ingredients == null || extraP == null ? null : ingredients + extraP;
  const linesOk = lines.length > 0 && lines.every((l) => l.id && parseQty(l.qty) != null);
  const shelfOk = shelfN == null || (Number.isInteger(shelfN) && shelfN >= 1 && shelfN <= 3650);
  const valid = canEdit && !!outN && extraP != null && linesOk && shelfOk;
  const first = !shown;

  const payloadLines = (): BomLineInput[] =>
    lines.map((l) => ({ org_ingredient_id: l.id as string, quantity: roundHalfAway(parseQty(l.qty) as number, 3), unit: l.unit }));

  const save = async () => {
    if (!valid || !outN || extraP == null) return;
    setBusy(true);
    try {
      const body = { output_qty: outN, extra_cost_per_batch: extraP, lines: payloadLines() };
      const act = { item: product.org_ingredient_id, ...body, shelfN };
      const client_ref = keys.keyFor(act);
      if (first) {
        await createProductionBom(orgId ?? "", { output_item_id: product.org_ingredient_id, shelf_life_days: shelfN, ...body, client_ref });
      } else {
        await createProductionBomVersion((shown as ProductionBom).id, { ...body, client_ref });
        if ((product.shelf_life_days ?? null) !== shelfN) await updateProductionItem(product.org_ingredient_id, { shelf_life_days: shelfN });
      }
      keys.settle(act);
      await invalidateFactory();
      toast.success(t("common.saved", "Saved"));
      onClose();
    } catch (e) {
      toast.error(getErrorMessage(e));
      if (isStaleRefusal(e)) void invalidateFactory();
    } finally {
      setBusy(false);
    }
  };

  const makeActive = async (b: ProductionBom) => {
    setBusy(true);
    try {
      await updateProductionBom(b.id, { is_active: true });
      await invalidateFactory();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const stopMaking = async () => {
    if (await confirm({
      title: t("factory.products.stopProducing", "Stop making this product"),
      description: product.name,
      confirmLabel: t("factory.products.stopProducing", "Stop making this product"),
      destructive: true,
    })) {
      try {
        await updateProductionItem(product.org_ingredient_id, { is_producible: false });
        await invalidateFactory();
        onClose();
      } catch (e) {
        toast.error(getErrorMessage(e));
      }
    }
  };

  const unit = unitLabel(t, product.unit);
  const kind = t("factory.kind.finished", "Finished product");
  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          {product.name}
          {shown ? (
            <StatusPill tone={shown.is_active ? "success" : "neutral"}>
              {shown.is_active
                ? t("factory.products.versionActive", { version: shown.version, defaultValue: `Version ${shown.version} · active` })
                : t("factory.products.versionInactive", { version: shown.version, defaultValue: `Version ${shown.version}` })}
            </StatusPill>
          ) : null}
        </SheetTitle>
        <SheetDescription>{t("factory.products.perBatchHint", { kind, unit, defaultValue: `${kind} · ${unit} · recipe per batch` })}</SheetDescription>
      </SheetHeader>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="bom-out">{t("factory.products.batchMakes", "One batch makes")}</Label>
              <div className="flex items-center gap-2">
                <Input id="bom-out" type="number" inputMode="decimal" min="0" step="0.001" value={outQty} onChange={(e) => setOutQty(e.target.value)} disabled={!canEdit} className="tabular" />
                <span className="text-sm text-muted-foreground">{unit}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bom-extra">{t("factory.products.extraCostLong", "Extra cost per batch (gas and labour)")}</Label>
              <Input id="bom-extra" type="number" inputMode="decimal" min="0" step="0.01" value={extra} onChange={(e) => setExtra(e.target.value)} disabled={!canEdit} className="tabular" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bom-shelf">{t("factory.products.shelfLife", "Shelf life")}</Label>
              <Input id="bom-shelf" type="number" inputMode="numeric" min="1" max="3650" step="1" value={shelf} onChange={(e) => setShelf(e.target.value)} disabled={!canEdit} placeholder={t("factory.products.noShelfLife", "None")} className="tabular" />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="p-2 text-start font-medium">{t("factory.products.ingredient", "Ingredient")}</th>
                  <th className="p-2 text-end font-medium">{t("factory.products.perBatch", "Per batch")}</th>
                  <th className="p-2 text-end font-medium">{t("factory.products.batchCost", "Batch cost")}</th>
                  <th className="w-8 p-2" />
                </tr>
              </thead>
              <tbody>
                {lines.map((l, k) => {
                  const c = costOf(l);
                  return (
                    <tr key={l.key} className="border-t align-top">
                      <td className="p-2">
                        {l.name}
                        <span className="block text-xs text-muted-foreground">
                          {c == null ? t("factory.reports.costMissing", "no cost") : `${fmtMoney(c)} / ${t("factory.products.atFactory", { unit: unitLabel(t, l.unit), defaultValue: `${unitLabel(t, l.unit)} at the factory` })}`}
                        </span>
                      </td>
                      <td className="p-2 text-end">
                        <span className="inline-flex items-center gap-1">
                          <Input type="number" inputMode="decimal" min="0" step="0.001" value={l.qty} disabled={!canEdit}
                            onChange={(e) => setLines((p) => p.map((x) => (x.key === l.key ? { ...x, qty: e.target.value } : x)))}
                            className="tabular h-8 w-24 text-end" aria-label={`${l.name}: ${t("factory.products.perBatch", "Per batch")}`} />
                          <span className="text-xs text-muted-foreground">{unitLabel(t, l.unit)}</span>
                        </span>
                      </td>
                      <td className="tabular p-2 text-end">{fmtMoney(lineCosts[k])}</td>
                      <td className="p-2">
                        {canEdit ? <Button variant="ghost" size="icon-sm" onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))} aria-label={t("common.remove", "Remove")}><X className="size-4" /></Button> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {canEdit ? (
            <div className="max-w-xs">
              <Combobox
                options={options}
                value={null}
                onChange={(id) => {
                  const c = catalogById.get(id);
                  if (c) setLines((p) => [...p, { key: ++lineKey, id: c.id, name: c.name, unit: c.unit, qty: "", bomCost: null }]);
                }}
                placeholder={t("factory.products.addLine", "Add an ingredient")}
              />
            </div>
          ) : null}

          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.products.ingredients", "Ingredients")}</dt><dd className="tabular">{fmtMoney(ingredients)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.products.extraCost", "Extra cost")}</dt><dd className="tabular">{fmtMoney(extraP)}</dd></div>
            <div className="flex justify-between font-medium"><dt>{t("factory.products.costOfBatch", "Cost of one batch")}</dt><dd className="tabular">{fmtMoney(batch)}</dd></div>
          </dl>
          {costMissing && lines.length ? <p className="text-xs text-muted-foreground">{t("factory.products.costUnknown", "Some ingredients have no cost yet.")}</p> : null}

          {versions.length ? (
            <section className="space-y-2 border-t pt-3">
              <h3 className="text-sm font-medium">{t("factory.products.versions", "Versions")}</h3>
              <ul className="space-y-1.5">
                {versions.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-3 text-sm">
                    <span>
                      {v.is_active
                        ? t("factory.products.versionActive", { version: v.version, defaultValue: `Version ${v.version} · active` })
                        : t("factory.products.versionInactive", { version: v.version, defaultValue: `Version ${v.version}` })}
                      <span className="ms-2 text-muted-foreground">{fmtNumber(v.output_qty)} {unit} · {fmtMoney(v.batch_cost)}</span>
                    </span>
                    {!v.is_active && canEdit ? <Button variant="outline" size="sm" disabled={busy} onClick={() => void makeActive(v)}>{t("factory.products.makeActive", "Make active")}</Button> : null}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">{t("factory.products.versionNote", "Open orders keep the version they were made with.")}</p>
            </section>
          ) : null}
        </div>
      </ScrollArea>

      <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
        {canEdit && !first ? <Button variant="ghost" onClick={() => void stopMaking()}>{t("factory.products.stopProducing", "Stop making this product")}</Button> : null}
        {!first && canEdit ? <Button variant="outline" onClick={() => setSelling(true)}><ShoppingBag className="size-4" />{t("factory.products.sell", "Sell this product")}</Button> : null}
        {canEdit ? (
          <Button loading={busy} disabled={!valid} onClick={() => void save()}>
            <Plus className="size-4" />
            {first ? t("factory.products.saveFirst", "Save recipe") : t("factory.products.saveVersion", "Save as new version")}
          </Button>
        ) : null}
      </SheetFooter>
      <SellDialog open={selling} onOpenChange={setSelling} orgId={orgId} product={product} />
    </>
  );
}
