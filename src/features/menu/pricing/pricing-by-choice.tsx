/**
 * Pricing & availability › Add-ons, "By choice": the same per-option price grid, grouped under each choice
 * (modifier group) heading in the choices' own order, options of no choice in a last "Other" group.
 *
 * Reads: the choices list (`GET /choices`, shared choices, not paged), each choice whole (`GET /choices/{id}`,
 * the data the choices editor's step 3 uses, for its options and their order) and ONE add-on catalogue request of
 * up to 500 options (the server's cap) for the options that belong to no choice. An organisation has tens of
 * choices and a few hundred options, so every row is on one screen and nothing is paged; the search box filters
 * the grouped rows client-side. Writes: NONE here. The rows are the page's own, so a saved cell goes through the
 * page's `putPriceOverride` / `deletePriceOverride` exactly as in the flat list.
 */
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useListAddonCatalog } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { Tag } from "lucide-react";
import { fetchChoice, useChoiceSummaries } from "../choices/use-choices-api";
import type { ChoiceDoc } from "../choices/choice-doc";

/** The server's cap on one add-on catalogue page. */
export const BY_CHOICE_CATALOG_CAP = 500;

/** One priced option row of the grouped view (the page turns it into a RowTarget). */
export interface ByChoiceOption {
  id: string;
  name: string;
  /** The catalogue price, in piastres. */
  price: number;
}
export interface ByChoiceGroup {
  /** A choice id, or "other". */
  key: string;
  name: string;
  options: ByChoiceOption[];
}

const matches = (name: string, q: string) => name.toLowerCase().includes(q);

/** Pure grouping: choices in their order, options in theirs, the catalogue's remaining options last. */
export function groupByChoice(
  docs: ChoiceDoc[],
  catalog: { id: string; name: string; price: number }[],
  lang: string,
  otherLabel: string,
): ByChoiceGroup[] {
  const ar = lang.startsWith("ar");
  const byId = new Map(catalog.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const groups: ByChoiceGroup[] = [];
  for (const doc of docs) {
    const options: ByChoiceOption[] = [];
    for (const o of doc.options) {
      const inCatalog = byId.get(o.id);
      if (!inCatalog && !o.is_active) continue;
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      options.push({
        id: o.id,
        name: inCatalog?.name ?? (ar && o.name_ar ? o.name_ar : o.name),
        price: inCatalog?.price ?? o.price,
      });
    }
    if (options.length > 0) groups.push({ key: doc.id ?? doc.name, name: ar && doc.name_ar ? doc.name_ar : doc.name, options });
  }
  const rest = catalog.filter((c) => !seen.has(c.id)).map((c) => ({ id: c.id, name: c.name, price: c.price }));
  if (rest.length > 0) groups.push({ key: "other", name: otherLabel, options: rest });
  return groups;
}

/** Keep the options whose name (or whose choice's name) holds `q`; drop the groups left empty. */
export function filterGroups(groups: ByChoiceGroup[], q: string): ByChoiceGroup[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return groups;
  return groups
    .map((g) => (matches(g.name, needle) ? g : { ...g, options: g.options.filter((o) => matches(o.name, needle)) }))
    .filter((g) => g.options.length > 0);
}

export function ByChoiceView({
  orgId,
  lang,
  search,
  catalogName,
  onOptions,
  renderGroup,
}: {
  orgId: string;
  lang: string;
  search: string;
  /** The page's own name rule for a catalogue option (translations). */
  catalogName: (m: { name: string; name_translations?: unknown }) => string;
  /** Every option shown here (unfiltered), so the page builds targets and Save for them. */
  onOptions: (options: ByChoiceOption[]) => void;
  /** The page's rows (desktop table or mobile cards) for one group. */
  renderGroup: (options: ByChoiceOption[]) => ReactNode;
}) {
  const { t } = useTranslation();
  const summaries = useChoiceSummaries(orgId, undefined, true);
  const catalogQ = useListAddonCatalog({ org_id: orgId, page: 1, per_page: BY_CHOICE_CATALOG_CAP });
  const docQs = useQueries({
    queries: (summaries.data ?? []).map((s) => ({
      queryKey: ["pricing-by-choice", "choice", s.id] as const,
      queryFn: () => fetchChoice(s.id),
      staleTime: 30_000,
    })),
  });

  const catalog = useMemo(
    () => (catalogQ.data?.data ?? []).map((a) => ({ id: a.id, name: catalogName(a), price: a.default_price })),
    [catalogQ.data, catalogName],
  );
  const loading = summaries.isLoading || catalogQ.isLoading || docQs.some((q) => q.isLoading);
  const failed = summaries.isError || catalogQ.isError || docQs.some((q) => q.isError);
  const docs = useMemo(() => docQs.map((q) => q.data).filter((d): d is ChoiceDoc => !!d), [docQs]);
  const otherLabel = t("menu.pricing.byChoice.other", "Other");
  const groups = useMemo(
    () => (loading || failed ? [] : groupByChoice(docs, catalog, lang, otherLabel)),
    [loading, failed, docs, catalog, lang, otherLabel],
  );

  // Publish every option once per change, so the page's targets / Save cover them.
  const published = useRef("");
  useEffect(() => {
    const all = groups.flatMap((g) => g.options);
    const sig = all.map((o) => `${o.id}:${o.price}:${o.name}`).join("|");
    if (sig === published.current) return;
    published.current = sig;
    onOptions(all);
  }, [groups, onOptions]);

  if (loading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (failed) {
    const err = summaries.error ?? catalogQ.error ?? docQs.find((q) => q.error)?.error;
    return (
      <ErrorState
        title={t("menu.pricing.byChoice.loadError", "Couldn't load the choices")}
        message={getErrorMessage(err)}
        onRetry={() => {
          void summaries.refetch();
          void catalogQ.refetch();
          docQs.forEach((q) => void q.refetch());
        }}
      />
    );
  }
  if (groups.length === 0) return <EmptyState icon={Tag} title={t("menu.pricing.noAddons", "No add-ons")} />;
  const shown = filterGroups(groups, search);
  const truncated = (catalogQ.data?.total ?? 0) > BY_CHOICE_CATALOG_CAP;

  return (
    <div className="space-y-6">
      {truncated ? (
        <p className="text-sm text-muted-foreground">
          {t("menu.pricing.byChoice.truncated", "Only the first {{count}} options are listed here. Switch to All options to see them all.", {
            count: BY_CHOICE_CATALOG_CAP,
          })}
        </p>
      ) : null}
      {shown.length === 0 ? (
        <EmptyState icon={Tag} title={t("menu.pricing.byChoice.noMatch", "No options match your search")} />
      ) : (
        shown.map((g) => (
          <section key={g.key} aria-labelledby={`pbc-${g.key}`} className="space-y-2">
            <h2 id={`pbc-${g.key}`} className="flex items-baseline gap-2 text-base font-semibold">
              {g.name}
              <span className="text-xs font-normal text-muted-foreground">
                {t("menu.pricing.byChoice.optionsCount", "{{count}} options", { count: g.options.length })}
              </span>
            </h2>
            {renderGroup(g.options)}
          </section>
        ))
      )}
    </div>
  );
}

/** The By choice / All options switch's option list (labels through `t`). */
export function viewOptions(t: (k: string, d: string) => string) {
  return [
    { value: "choice" as const, label: t("menu.pricing.byChoice.byChoice", "By choice") },
    { value: "all" as const, label: t("menu.pricing.byChoice.allOptions", "All options") },
  ];
}
