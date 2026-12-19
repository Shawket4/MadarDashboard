import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Factory } from "lucide-react";

import { ErrorState } from "@/components/app/empty-state";
import { Link } from "@/components/app/link";
import { Page, PageHeader } from "@/components/app/page";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetFactoryToday } from "@/data/api/generated/api";
import type { FinishedGoodRow, ShortageRow } from "@/data/api/generated/models";
import { keepScope } from "@/data/scope/list-search";
import { Cap } from "@/generated/capabilities";
import { fmtDate, fmtNumber } from "@/lib/format";
import { ltrIsolate } from "@/lib/phone";
import { NoFactory } from "./no-factory";
import { OrderDialog } from "./order-dialog";
import { OrderDrawer } from "./order-drawer";
import { ORDER_TONES, orderStatusLabel, unitLabel } from "./lib";
import { useFactory } from "./use-factory";

/** Shortages grouped the way the card reads: per open order, else per product's one batch. */
export function groupShortages(rows: ShortageRow[]): { key: string; order_id?: string | null; reference?: string | null; product: string; rows: ShortageRow[] }[] {
  const out = new Map<string, { key: string; order_id?: string | null; reference?: string | null; product: string; rows: ShortageRow[] }>();
  for (const r of rows) {
    const key = r.order_id ?? `p:${r.output_item_id}`;
    const g = out.get(key) ?? { key, order_id: r.order_id, reference: r.reference, product: r.output_name, rows: [] };
    g.rows.push(r);
    out.set(key, g);
  }
  return [...out.values()];
}

export function TodayPage() {
  const { t } = useTranslation();
  const f = useFactory();
  const [newOpen, setNewOpen] = useState(false);
  const [makeProduct, setMakeProduct] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const factoryId = f.factory?.branch_id ?? "";
  const today = useGetFactoryToday(factoryId, { query: { enabled: !!factoryId } });
  const d = today.data;
  const shortages = useMemo(() => groupShortages(d?.shortages ?? []), [d?.shortages]);
  const canCreate = f.at.can(Cap.productionOrdersCreate);

  const goodMeta = (g: FinishedGoodRow) => {
    const bits: string[] = [];
    if (g.oldest_in_on) bits.push(t("factory.today.madeOn", { date: fmtDate(g.oldest_in_on), defaultValue: `made ${fmtDate(g.oldest_in_on)}` }));
    else if (g.expires_on) bits.push(t("factory.today.useBy", { date: fmtDate(g.expires_on), defaultValue: `use by ${fmtDate(g.expires_on)}` }));
    return bits.join(" · ");
  };

  const header = (
    <PageHeader
      title={t("factory.today.title", "Factory today")}
      subtitle={f.factory?.name}
      actions={f.factory && canCreate ? <Button onClick={() => { setMakeProduct(null); setNewOpen(true); }}>{t("factory.today.make", "Make")}</Button> : undefined}
    />
  );

  if (!f.factory) {
    return (
      <Page>
        {header}
        {f.isLoading ? <Skeleton className="h-40 w-full" /> : f.error ? <ErrorState message={String(f.error)} onRetry={f.refetch} /> : <NoFactory />}
      </Page>
    );
  }
  if (today.error) {
    return <Page>{header}<ErrorState onRetry={() => void today.refetch()} /></Page>;
  }

  return (
    <Page>
      {header}
      {today.isLoading || !d ? (
        <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-48" /><Skeleton className="h-48" /></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="lg:row-span-2">
            <CardHeader><CardTitle>{t("factory.today.finishedGoods", "Finished goods in stock")}</CardTitle></CardHeader>
            <CardContent>
              {d.finished_goods.length ? (
                <ul className="divide-y">
                  {d.finished_goods.map((g) => (
                    <li key={g.org_ingredient_id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <span className="min-w-0">
                        <span className="font-medium">{g.name}</span>
                        <span className="tabular text-muted-foreground"> · {fmtNumber(g.on_hand)} {unitLabel(t, g.unit)}</span>
                        {goodMeta(g) ? <span className="text-muted-foreground"> · {goodMeta(g)}</span> : null}
                      </span>
                      <span className="flex items-center gap-1.5">
                        {g.low ? <StatusPill tone="warning" size="sm">{t("factory.today.low", "Low")}</StatusPill> : null}
                        {g.age_state === "expiring_today" ? <StatusPill tone="warning" size="sm">{t("factory.today.expiringToday", "Expiring today")}</StatusPill> : null}
                        {g.age_state === "expired" ? <StatusPill tone="danger" size="sm">{t("factory.today.expired", "Expired")}</StatusPill> : null}
                        {canCreate && g.low ? <Button variant="outline" size="sm" onClick={() => { setMakeProduct(g.org_ingredient_id); setNewOpen(true); }}>{t("factory.today.make", "Make")}</Button> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">{t("factory.today.dueEmpty", "No production orders yet. Make a product whenever you choose.")}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{t("factory.today.ingredientsShort", "Short ingredients")}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {shortages.length ? shortages.map((g) => (
                <div key={g.key} className="space-y-1">
                  <p className="text-sm font-medium">
                    {g.reference
                      ? t("factory.today.forOrder", { ref: ltrIsolate(g.reference), defaultValue: `For ${g.reference}` })
                      : t("factory.today.batchFor", { product: g.product, defaultValue: `Ingredients for a batch of ${g.product}` })}
                  </p>
                  <ul className="space-y-1">
                    {g.rows.map((r) => (
                      <li key={r.org_ingredient_id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span>
                          {r.name}
                          <span className="text-muted-foreground"> · {t("factory.today.needHave", { need: `${fmtNumber(r.need)} ${unitLabel(t, r.unit)}`, have: `${fmtNumber(r.on_hand)} ${unitLabel(t, r.unit)}`, defaultValue: `need ${fmtNumber(r.need)} ${unitLabel(t, r.unit)}, have ${fmtNumber(r.on_hand)} ${unitLabel(t, r.unit)}` })}</span>
                        </span>
                        <StatusPill tone="danger" size="sm">{t("factory.today.shortBy", { qty: `${fmtNumber(r.short)} ${unitLabel(t, r.unit)}`, defaultValue: `Short ${fmtNumber(r.short)} ${unitLabel(t, r.unit)}` })}</StatusPill>
                      </li>
                    ))}
                  </ul>
                </div>
              )) : <p className="text-sm text-muted-foreground">{t("factory.today.allInStock", "Every ingredient is in stock.")}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center justify-between">{t("factory.today.requestsWaiting", "Requests waiting for you")}<span className="tabular">{fmtNumber(d.requests_waiting)}</span></CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {d.requests_waiting === 0 ? <p className="text-sm text-muted-foreground">{t("factory.today.requestsEmpty", "None yet. Requests are filled from factory stock.")}</p> : null}
              {d.dispatch_queue > 0 ? <p className="text-sm text-muted-foreground">{t("factory.today.dispatchQueue", "Waiting to be sent")}: <span className="tabular">{fmtNumber(d.dispatch_queue)}</span></p> : null}
              <Link to="/inventory/transfers" search={keepScope} className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
                {t("factory.today.openTransfers", "Open transfers")}<ChevronRight className="size-4 rtl:rotate-180" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center justify-between">{t("factory.today.dueToday", "Due today")}<span className="tabular">{fmtNumber(d.due.length)}</span></CardTitle></CardHeader>
            <CardContent>
              {d.due.length ? (
                <ul className="divide-y">
                  {d.due.map((o) => (
                    <li key={o.id}>
                      <button type="button" onClick={() => setOpenId(o.id)} className="flex w-full items-center justify-between gap-2 py-2.5 text-start text-sm">
                        <span><span dir="ltr" className="font-mono font-medium">{o.reference}</span> · {o.output_name} · <span className="tabular">{fmtNumber(o.planned_qty)} {unitLabel(t, o.unit)}</span></span>
                        <StatusPill tone={ORDER_TONES[o.status] ?? "neutral"} size="sm">{orderStatusLabel(t, o.status)}</StatusPill>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">{t("factory.today.dueEmpty", "No production orders yet. Make a product whenever you choose.")}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center justify-between">{t("factory.today.madeSoFar", "Made so far today")}<span className="tabular">{fmtNumber(d.made_today_total)}</span></CardTitle></CardHeader>
            <CardContent>
              {d.made_today.length ? (
                <ul className="space-y-1">
                  {d.made_today.map((m) => (
                    <li key={m.output_item_id} className="flex justify-between text-sm"><span>{m.name}</span><span className="tabular">{fmtNumber(m.good_qty)} {unitLabel(t, m.unit)}</span></li>
                  ))}
                </ul>
              ) : <p className="flex items-center gap-2 text-sm text-muted-foreground"><Factory className="size-4" />{t("factory.today.dueEmpty", "No production orders yet. Make a product whenever you choose.")}</p>}
            </CardContent>
          </Card>
        </div>
      )}
      <OrderDialog open={newOpen} onOpenChange={setNewOpen} orgId={f.orgId} factoryId={factoryId} defaultProductId={makeProduct} onDone={(o) => setOpenId(o.id)} />
      <OrderDrawer orderId={openId} onOpenChange={(o) => !o && setOpenId(null)} today={d?.date ?? ""} />
    </Page>
  );
}
