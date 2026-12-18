import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@/components/app/link";
import { AlertTriangle, ClipboardList, Plus, Search, Sparkles } from "lucide-react";
import { toast } from "@/components/ui/toast";

import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/app/status-pill";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/app/combobox";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { SegmentedControl } from "@/components/app/segmented-control";
import { useConfirm } from "@/components/app/confirm-dialog";
import type { OrgIngredient, StocktakeItem } from "@/data/api/generated/models";
import { cancelStocktake, finalizeStocktake, upsertItems, useGetStocktake, useListCatalog } from "@/data/api/generated/api";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { getErrorMessage } from "@/data/api/errors";
import { useOrgId } from "@/hooks/use-org-id";
import { useDropUnknown, useListFilters, useSearchInput } from "@/data/scope/use-list-filters";
import { countsSearch } from "./search";
import { fmtMoney, fmtNumber, fmtTime, fmtUnit } from "@/lib/format";
import { useShake } from "@/lib/motion";
import { AnimatedFigure } from "@/components/app/animated-figure";
import { rules } from "@/lib/rules";
import { cn } from "@/lib/utils";
import {
  VARIANCE_REASONS, buildCountPayload, invalidateInventory, isVarianceFlagged, missingReasons, parseCount, rowUnitCost,
} from "./lib";
import { isPickable } from "./archive";
import { ArchivedBadge, useArchivedIngredientIds } from "./archive";
import { keepScope } from "@/data/scope/list-search";

const SUCCESS_TEXT = "text-[color-mix(in_oklch,var(--color-success)_60%,var(--color-foreground))]";
const DANGER_TEXT = "text-[color-mix(in_oklch,var(--color-destructive)_60%,var(--color-foreground))]";
const WARNING_TEXT = "text-[color-mix(in_oklch,var(--color-warning)_55%,var(--color-foreground))]";
const INFO_TEXT = "text-[color-mix(in_oklch,var(--color-info)_60%,var(--color-foreground))]";

interface Props {
  stocktakeId: string;
  onFinalized: (id: string) => void;
  onCancelled: () => void;
}

type Filter = "all" | "uncounted" | "counted" | "flagged";

/** A row the manager can count: a snapshot item, or a found item added locally. */
type Row = Pick<
  StocktakeItem,
  "org_ingredient_id" | "ingredient_name" | "unit" | "category_id" | "category_name" | "opening_qty" | "book_qty" | "unit_cost" | "unit_cost_exact" | "is_new"
>;

/**
 * The count editor: every catalog ingredient in scope, counted against live
 * book stock. Autosave is queued so a keystroke can never race a save, and
 * finalize flushes the queue first, so the server always judges the numbers
 * on screen. A save sends only the rows changed here, so two people counting
 * the same count on two devices never write over each other's figures.
 */
export function CountEditor({ stocktakeId, onFinalized, onCancelled }: Props) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const orgId = useOrgId();
  // Counting, finalizing and cancelling are stocktakes:update: without
  // inventory.counts.edit the open count is shown read-only.
  const canCount = useAuthz().can(Cap.inventoryCountsEdit);
  const archivedIds = useArchivedIngredientIds(orgId);
  // Book stock keeps moving while the count is open (sales, deliveries), so
  // the baseline is refreshed periodically — the same figure finalize will use.
  const stocktake = useGetStocktake(stocktakeId, { query: { enabled: !!stocktakeId, refetchInterval: 30_000 } });
  const data = stocktake.data;
  const threshold = data?.variance_threshold_pct ?? 10;
  const scopeKind = (data?.scope as { kind?: string } | undefined)?.kind ?? "full";
  // A full count lists the catalog as it was when the count opened: an
  // ingredient added since is offered by "Add an item…" too (owner, 2026-12-05).
  const catalog = useListCatalog(orgId ?? "", undefined, { query: { enabled: !!orgId } });

  const [counts, setCounts] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<Row[]>([]);
  // Search / category / status filter live in the counts page's URL
  // (./search.ts), so stepping away mid-count comes back to the same view.
  const { values: f, set } = useListFilters(countsSearch);
  const [search, setSearch] = useSearchInput(f.cq, (cq) => set({ cq }));
  const category = f.ccat || "all";
  const setCategory = (v: string) => set({ ccat: v === "all" ? "" : v });
  const filter: Filter = f.cfilter;
  const setFilter = (v: Filter) => set({ cfilter: v });
  const [saving, setSaving] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  // A refused finalize shakes its button as well as toasting.
  const finalizeRef = useRef<HTMLButtonElement>(null);
  const [refused, setRefused] = useState(0);
  useShake(finalizeRef, refused);

  const hydrated = useRef(false);
  // What the count was opened with: a state equal to it is not an edit, and must not autosave.
  const hydratedState = useRef<{ counts: Record<string, string>; reasons: Record<string, string> } | null>(null);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const dirty = useRef(false);
  const latest = useRef({ counts, reasons, rowIds: [] as string[] });
  /** Rows the server holds a figure for, as far as this screen has seen or sent: clearing one un-counts it. */
  const held = useRef(new Set<string>());
  /**
   * Rows changed on this screen since the last save that landed: the only ones a save sends. Sending every
   * row with a figure wrote this copy's stale figures over another device's on the same count (FDASH-U2).
   */
  const changed = useRef(new Set<string>());

  useEffect(() => {
    if (data && !hydrated.current) {
      const c: Record<string, string> = {};
      const r: Record<string, string> = {};
      for (const it of data.items) {
        if (it.counted_qty != null) {
          c[it.org_ingredient_id] = String(it.counted_qty);
          held.current.add(it.org_ingredient_id);
        }
        if (it.variance_reason) r[it.org_ingredient_id] = it.variance_reason;
      }
      setCounts(c);
      setReasons(r);
      hydrated.current = true;
      hydratedState.current = { counts: c, reasons: r };
    }
  }, [data]);

  // Snapshot rows plus any found items not yet persisted by a save.
  const rows: Row[] = useMemo(() => {
    const items = data?.items ?? [];
    const known = new Set(items.map((i) => i.org_ingredient_id));
    return [...items, ...extras.filter((e) => !known.has(e.org_ingredient_id))];
  }, [data, extras]);

  useEffect(() => {
    latest.current = { counts, reasons, rowIds: rows.map((r) => r.org_ingredient_id) };
  }, [counts, reasons, rows]);

  /** Send the latest local state. Serialised: a save in flight is awaited first. */
  const flush = useCallback(async (): Promise<boolean> => {
    // Read-only (no inventory.counts.edit): nothing can be typed, nothing is sent.
    if (!canCount) return true;
    if (inFlight.current) {
      await inFlight.current;
    }
    if (!dirty.current) return true;
    dirty.current = false;
    const { counts: c, reasons: r, rowIds } = latest.current;
    const sending = new Set(changed.current);
    changed.current.clear();
    const items = buildCountPayload(
      rowIds.filter((id) => sending.has(id)),
      c,
      r,
      held.current,
    );
    if (items.length === 0) return true;
    setSaving(true);
    const p = upsertItems(stocktakeId, { items })
      .then(() => {
        for (const it of items) {
          if (it.counted_qty == null) held.current.delete(it.org_ingredient_id);
          else held.current.add(it.org_ingredient_id);
        }
        return true;
      })
      .catch((e: unknown) => {
        // Still unsent: the next save carries them (with anything changed since).
        for (const id of sending) changed.current.add(id);
        dirty.current = true;
        toast.error(getErrorMessage(e));
        return false;
      })
      .finally(() => {
        setSaving(false);
        inFlight.current = null;
      });
    inFlight.current = p;
    return p;
  }, [stocktakeId, canCount]);

  // Leaving the page inside the debounce must not drop what was typed (WEB-U10):
  // on unmount, whatever is still unsent goes now. `flush` reads refs only, so
  // the last one is safe to call after the screen is gone.
  const flushOnLeave = useRef(flush);
  useEffect(() => {
    flushOnLeave.current = flush;
  }, [flush]);
  useEffect(
    () => () => {
      if (dirty.current) void flushOnLeave.current();
    },
    [],
  );

  // Debounced autosave whenever the manager edits counts / reasons. Not for the
  // figures the count was opened with (they were never typed), and never
  // without inventory.counts.edit: that save was a 403 toast on every open.
  useEffect(() => {
    if (!hydrated.current || !canCount) return;
    // The opened figures themselves (every edit makes a new object): nothing to send. The render before
    // them (still the empty state, with the count already loaded) had marked the screen dirty, which a
    // save on leaving would have sent as the opened figures over newer ones.
    if (counts === hydratedState.current?.counts && reasons === hydratedState.current?.reasons) {
      dirty.current = false;
      return;
    }
    dirty.current = true;
    const tmr = setTimeout(() => void flush(), 1200);
    return () => clearTimeout(tmr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counts, reasons]);

  const categories = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows) m.set(r.category_id, r.category_name);
    return Array.from(m.entries());
  }, [rows]);
  // A remembered category this count no longer lists falls back to "All".
  useDropUnknown(category, data ? categories.map(([id]) => id) : undefined, () => set({ ccat: "" }));

  const visible = useMemo(() => {
    let list = rows;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((it) => it.ingredient_name.toLowerCase().includes(q));
    }
    if (category !== "all") list = list.filter((it) => it.category_id === category);
    if (filter !== "all") {
      list = list.filter((it) => {
        const counted = parseCount(counts[it.org_ingredient_id]);
        if (filter === "counted") return counted != null;
        if (filter === "uncounted") return counted == null;
        return counted != null && isVarianceFlagged(it.book_qty, counted, threshold);
      });
    }
    return list;
  }, [rows, search, category, filter, counts, threshold]);

  const stats = useMemo(() => {
    let net = 0;
    let countedCount = 0;
    for (const it of rows) {
      const counted = parseCount(counts[it.org_ingredient_id]);
      if (counted == null) continue;
      countedCount++;
      // The server values each row as round((counted − book) × unit cost) and sums those (madar-money `line_cost`).
      const cost = rowUnitCost(it);
      if (cost != null) net += rules.line_cost(counted - it.book_qty, cost);
    }
    return { net, countedCount, total: rows.length };
  }, [rows, counts]);

  const missing = useMemo(() => missingReasons(rows, counts, reasons, threshold), [rows, counts, reasons, threshold]);

  const addableOptions = useMemo(() => {
    const present = new Set(rows.map((r) => r.org_ingredient_id));
    return (catalog.data ?? [])
      .filter((c: OrgIngredient) => !present.has(c.id) && isPickable(c))
      .map((c: OrgIngredient) => ({ value: c.id, label: c.name, hint: c.category_name }));
  }, [catalog.data, rows]);

  const addFoundItem = (id: string) => {
    const ing = (catalog.data ?? []).find((c) => c.id === id);
    if (!ing) return;
    setExtras((prev) => [
      ...prev,
      {
        org_ingredient_id: ing.id,
        ingredient_name: ing.name,
        unit: ing.unit,
        category_id: ing.category_id,
        category_name: ing.category_name,
        opening_qty: 0,
        book_qty: 0,
        unit_cost: ing.cost_per_unit ?? null,
        unit_cost_exact: ing.cost_per_unit ?? null,
        is_new: true,
      },
    ]);
  };

  const finalize = async () => {
    if (missing.length > 0) {
      toast.error(t("inventory.stocktakes.finalizeBlocked", "Add a reason to every flagged item before finalizing"));
      return;
    }
    setFinalizing(true);
    try {
      dirty.current = true;
      const ok = await flush();
      if (!ok) {
        setRefused((n) => n + 1);
        return;
      }
      await finalizeStocktake(stocktakeId);
      await invalidateInventory();
      onFinalized(stocktakeId);
    } catch (e) {
      toast.error(getErrorMessage(e));
      setRefused((n) => n + 1);
    } finally {
      setFinalizing(false);
    }
  };

  const cancel = async () => {
    if (await confirm({
      title: t("inventory.stocktakes.cancelTitle", "Discard this count?"),
      description: t("inventory.stocktakes.cancelConsequence", "Every figure entered in this open count is thrown away. Book stock stays as it is."),
      destructive: true,
      confirmLabel: t("inventory.stocktakes.cancel", "Cancel stocktake"),
    })) {
      try {
        await cancelStocktake(stocktakeId);
        await invalidateInventory();
        onCancelled();
      } catch (e) {
        toast.error(getErrorMessage(e));
      }
    }
  };

  const newCount = rows.filter((r) => r.is_new).length;

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{t("inventory.stocktakes.openCount", "Open count")}</span>
            <StatusPill tone="accent">{t("inventory.stocktakes.inProgress", "In progress")}</StatusPill>
            {data ? <bdi className="text-sm text-muted-foreground tabular">{fmtTime(data.started_at)}</bdi> : null}
            {saving ? <span className="text-xs text-muted-foreground">{t("common.saving", "Saving…")}</span> : null}
          </div>
          <span className="font-mono text-sm text-muted-foreground tabular">
            {t("inventory.stocktakes.progress", { done: stats.countedCount, total: stats.total, defaultValue: `${stats.countedCount}/${stats.total} done` })}
          </span>
        </div>
        {newCount > 0 ? (
          <p className="flex items-start gap-2 rounded-lg bg-info/10 p-2.5 text-xs">
            <Sparkles className={cn("mt-0.5 size-3.5 shrink-0", INFO_TEXT)} />
            {t("inventory.stocktakes.newHereHint", { count: newCount, defaultValue: `${newCount} ingredients have never been counted or moved at this branch. Counting them is what starts tracking them here.` })}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("common.search", "Search")} className="h-9 ps-8" />
          </div>
          {categories.length > 1 ? (
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("inventory.stocktakes.allCategories", "All categories")}</SelectItem>
                {categories.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}
              </SelectContent>
            </Select>
          ) : null}
          <SegmentedControl<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: t("common.all", "All") },
              { value: "uncounted", label: t("inventory.stocktakes.filterUncounted", "To count") },
              { value: "counted", label: t("inventory.stocktakes.filterCounted", "Counted") },
              { value: "flagged", label: t("inventory.stocktakes.filterFlagged", "Flagged") },
            ]}
          />
          {canCount && (scopeKind !== "full" || addableOptions.length > 0) ? (
            <div className="w-full sm:w-56">
              <Combobox
                options={addableOptions}
                value={null}
                onChange={addFoundItem}
                placeholder={t("inventory.stocktakes.addItem", "Add an item…")}
              />
            </div>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {stocktake.isError && !data ? (
          <ErrorState
            title={t("inventory.stocktakes.loadFailed", "Couldn't load the open count")}
            onRetry={() => void stocktake.refetch()}
          />
        ) : stocktake.isLoading ? (
          <div className="overflow-hidden rounded-lg border">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex h-14 items-center gap-4 border-b px-4 last:border-0">
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-10 w-28" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={t("inventory.stocktakes.nothingToCount", "Nothing to count yet")}
            description={t("inventory.stocktakes.nothingToCountHint", "This organization has no ingredients in its catalog. Add ingredients first, then count them here.")}
            action={<Link to="/inventory/ingredients" search={keepScope} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}><Plus className="size-4" />{t("inventory.catalog.newItem", "New ingredient")}</Link>}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.stocktakes.ingredient", "Ingredient")}</TableHead>
                  <TableHead className="text-end">{t("inventory.stocktakes.bookStock", "Book stock")}</TableHead>
                  <TableHead className="text-end">{t("inventory.stocktakes.counted", "Counted")}</TableHead>
                  <TableHead className="text-end">{t("inventory.stocktakes.difference", "Difference")}</TableHead>
                  <TableHead className="text-end">{t("inventory.stocktakes.value", "Value")}</TableHead>
                  <TableHead>{t("inventory.stocktakes.reason", "Reason")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((it) => {
                  const id = it.org_ingredient_id;
                  const raw = counts[id] ?? "";
                  const counted = parseCount(raw);
                  const diff = counted != null ? counted - it.book_qty : null;
                  const cost = rowUnitCost(it);
                  const value = diff != null && cost != null ? rules.line_cost(diff, cost) : null;
                  const flagged = counted != null && isVarianceFlagged(it.book_qty, counted, threshold);
                  const needsReason = flagged && !reasons[id];
                  const moved = Math.abs(it.book_qty - it.opening_qty) > 1e-9;
                  return (
                    <TableRow key={id} className={cn(flagged && "bg-warning/8")}>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{it.ingredient_name}</span>
                          {archivedIds.has(it.org_ingredient_id) ? <ArchivedBadge /> : null}
                          {it.is_new ? <StatusPill tone="info" size="sm" icon={Sparkles}>{t("inventory.stocktakes.newHere", "New here")}</StatusPill> : null}
                          {flagged ? <StatusPill tone="warning" size="sm">{t("inventory.flagged", "Flagged")}</StatusPill> : null}
                        </div>
                        <p className="text-xs text-muted-foreground">{it.category_name}</p>
                      </TableCell>
                      <TableCell className="text-end font-mono tabular">
                        {fmtNumber(it.book_qty)} {fmtUnit(it.unit)}
                        {moved ? (
                          <p className="font-sans text-xs text-muted-foreground">
                            {t("inventory.stocktakes.atStart", { qty: fmtNumber(it.opening_qty), defaultValue: `was ${fmtNumber(it.opening_qty)} at start` })}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-end">
                        <Input
                          type="number" inputMode="decimal" step="0.001" min="0"
                          value={raw}
                          disabled={!canCount}
                          aria-label={`${t("inventory.stocktakes.counted", "Counted")} ${it.ingredient_name}`}
                          onChange={(e) => {
                            changed.current.add(id);
                            setCounts((prev) => ({ ...prev, [id]: e.target.value }));
                          }}
                          className="ms-auto h-10 w-28 text-base tabular"
                        />
                      </TableCell>
                      <TableCell className={cn("text-end font-mono tabular", diff != null && diff < 0 ? DANGER_TEXT : diff != null && diff > 0 ? SUCCESS_TEXT : "font-sans text-muted-foreground")}>
                        {diff != null ? <bdi>{fmtNumber(diff, { signDisplay: "exceptZero" })}</bdi> : t("inventory.stocktakes.notCounted", "not counted")}
                      </TableCell>
                      <TableCell className="text-end font-mono tabular"><bdi>{value != null ? fmtMoney(value) : "—"}</bdi></TableCell>
                      <TableCell>
                        {flagged ? (
                          <Select disabled={!canCount} value={reasons[id] ?? ""} onValueChange={(v) => {
                              changed.current.add(id);
                              setReasons((prev) => ({ ...prev, [id]: v }));
                            }}>
                            <SelectTrigger className={cn("h-10 w-44", needsReason && "border-destructive")}
                              aria-invalid={needsReason || undefined}>
                              <SelectValue placeholder={t("inventory.stocktakes.reason", "Reason")} />
                            </SelectTrigger>
                            <SelectContent>
                              {VARIANCE_REASONS.map((r) => <SelectItem key={r} value={r}>{t(`inventory.varianceReasons.${r}`, r)}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        ) : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {visible.length === 0 && rows.length > 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-6 text-center text-muted-foreground">{t("common.noResults", "No results found")}</TableCell></TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        )}

        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          {t("inventory.stocktakes.salesWarning", "Book stock keeps moving while you count. Finalizing compares your counts with book stock at that moment, so sales during the count are not treated as shrinkage.")}
        </p>

        <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-wrap items-center justify-between gap-3 border-t bg-card px-6 py-3">
          <div className="text-sm">
            <span className="font-medium">{t("inventory.stocktakes.netDifference", "Net difference")}</span>{" "}
            <bdi className={cn("font-mono font-semibold tabular", stats.net < 0 ? DANGER_TEXT : stats.net > 0 ? SUCCESS_TEXT : "")}><AnimatedFigure text={fmtMoney(stats.net, { signed: true })} /></bdi>
            {missing.length > 0 ? (
              <span className={cn("ms-3", WARNING_TEXT)}>{t("inventory.stocktakes.needReason", { count: missing.length, defaultValue: `${missing.length} need a reason` })}</span>
            ) : null}
          </div>
          {canCount ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void cancel()}>{t("inventory.stocktakes.cancel", "Cancel stocktake")}</Button>
              <Button ref={finalizeRef} loading={finalizing} disabled={missing.length > 0 || rows.length === 0} onClick={() => void finalize()}>
                {t("inventory.stocktakes.reviewFinalize", "Review & finalize")}
              </Button>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
