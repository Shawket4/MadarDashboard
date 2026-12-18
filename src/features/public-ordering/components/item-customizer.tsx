import { useCallback, useEffect, useMemo, useState } from "react";
import { AssetImage, assetOf } from "@/components/app/asset-image";
import { useTranslation } from "react-i18next";
import { Check, Minus, Plus, Search, UtensilsCrossed, X } from "lucide-react";

import type { DeliveryOptionPricing } from "@/data/api/generated/models/deliveryOptionPricing";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { fmtMoney } from "@/lib/format";
import { getTranslatedName, getTranslatedDescription } from "@/lib/translation";
import i18n from "@/i18n";

import type {
  CartLine,
  CatalogAddon as DeliveryAddonOption,
  CatalogItem,
  CatalogModifierGroup,
  CatalogOptional,
  SelectedAddon,
  SelectedOptional,
} from "../types";
import { useShowPrices } from "../price-mode";
import { itemBasePrice, lineUnitPrice, newUid } from "../utils";
import { channelPrices, optionCharge, priceOptions, storefrontView, type DosePriced } from "../pricing";
import { fmtTicks, holdFor, holdTicks, itemDoses, soldTicks, startTicks, stepTicks, stopAt, stopLabel, stopsFor, unitIn, wasDialled } from "../dose";
import { DoseDial, DoseStopChips } from "./dose-dial";
import { FIELD_LIMITS } from "../limits";
import { OverflowText } from "@/components/ui/overflow-text";

interface ItemCustomizerProps {
  item: CatalogItem | null;
  /** Org-wide global addon catalog (same options on EVERY item, POS model). */
  addons: DeliveryAddonOption[];
  /** The menu's pricing views for its options (`option_pricing`), when sent. */
  optionPricing?: DeliveryOptionPricing[] | null;
  /** When editing an existing line, its current configuration. */
  editing?: CartLine | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (line: CartLine) => void;
  /**
   * The shop's read-only menu: every option can be picked and the price
   * follows, but there is no cart to add to — the footer shows the total.
   */
  viewOnly?: boolean;
}

/**
 * `milk_type` is a single-select swap (radio chips, optional, re-tap clears); every
 * other addon type (`coffee_type`, `extra`, and any custom group) is multi-select
 * with qty steppers. The offered groups are derived from the item's own configured
 * addons (see `groups` below) — no hard-coded type list — so custom modifier groups
 * appear. Addon availability/price is resolved server-side per channel.
 */
const SINGLE_SELECT_TYPES = new Set<string>(["milk_type"]);

/** Map of addon_item_id → quantity (single-select types hold at most one key). */
type AddonSelections = Record<string, number>;

export function ItemCustomizer({
  item,
  addons,
  optionPricing,
  editing,
  open,
  onOpenChange,
  onConfirm,
  viewOnly = false,
}: ItemCustomizerProps) {
  const { t } = useTranslation();
  const lang = i18n.resolvedLanguage ?? i18n.language ?? "en";
  // Off on the menu without prices: its menu has no figure to price with, so
  // nothing below prices anything, and nothing shows a price.
  const showPrices = useShowPrices();

  const [size, setSize] = useState<string | null>(null);
  const [selections, setSelections] = useState<AddonSelections>({});
  const [optionals, setOptionals] = useState<Set<string>>(new Set());
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [addonQuery, setAddonQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  // Doses the customer has dialled, in ticks, by the dose option's id. A dose
  // not in here still follows the size (it starts at the size's own amount);
  // an OPTIONAL one not in here is untouched: nothing is sent, no line is made.
  const [dialled, setDialled] = useState<Record<string, number>>({});

  // The item's doses (../dose.ts): each is a dial under the sizes, and neither
  // its group nor its option is ever offered as an add-on to tick.
  const doses = useMemo(() => {
    if (!item) return [];
    const groupOf = new Map((item.modifier_groups ?? []).map((g) => [g.group_id, g]));
    const addonOf = new Map(addons.map((a) => [a.addon_item_id, a]));
    return itemDoses(item).map((d) => {
      const group = groupOf.get(d.groupId);
      const option = group?.options.find((o) => o.option_id === d.optionId) ?? addonOf.get(d.optionId);
      return {
        ...d,
        title: group ? getTranslatedName({ name: group.name, name_translations: group.name_translations }, lang) : (option?.name ?? ""),
        name: option?.name ?? group?.name ?? "",
        name_translations: option?.name_translations ?? group?.name_translations ?? {},
        type: addonOf.get(d.optionId)?.type ?? group?.addon_type ?? "extra",
      };
    });
  }, [item, addons, lang]);
  const doseGroupIds = useMemo(() => new Set(doses.map((d) => d.groupId)), [doses]);
  const doseOptionIds = useMemo(() => new Set(doses.map((d) => d.optionId)), [doses]);
  /** Where a dose's dial stands: what was dialled, else the size's own amount; always held to the size's range. */
  const ticksOf = useCallback(
    (d: { optionId: string; rule: (typeof doses)[number]["rule"] }, at: string | null = size) =>
      holdFor(d.rule, at, dialled[d.optionId] ?? startTicks(d.rule, at)),
    [dialled, size],
  );
  /** What the line sells of a dose (the rule's `sold`): `null` for an optional dose nobody touched. */
  const soldOf = useCallback(
    (d: { optionId: string; rule: (typeof doses)[number]["rule"] }) => soldTicks(d.rule, size, dialled[d.optionId] ?? null),
    [dialled, size],
  );

  // Per-item allowlist set. Empty = item has no configuration.
  const allowedSet = useMemo(
    () => new Set(item?.allowed_addon_ids ?? []),
    [item],
  );

  // Default view: only the item's configured addons (nothing when allowedSet is empty).
  // "Show all" bypasses the filter and shows the full available catalog.
  //
  // Groups are derived DYNAMICALLY from whatever addon types the item actually
  // offers — not a hard-coded list — so custom modifier groups (beyond
  // milk/coffee/extra) surface too. milk_type/coffee_type keep their swap ordering
  // and 'extra' sorts last; any other type slots in between, alphabetically.
  const groups = useMemo(() => {
    const byType = new Map<string, DeliveryAddonOption[]>();
    for (const a of addons) {
      if (!a.is_available) continue;
      if (doseOptionIds.has(a.addon_item_id)) continue;
      if (!showAll && !allowedSet.has(a.addon_item_id)) continue;
      const list = byType.get(a.type) ?? [];
      list.push(a);
      byType.set(a.type, list);
    }
    const rank = (type: string) =>
      type === "milk_type" ? 0 : type === "coffee_type" ? 1 : type === "extra" ? 3 : 2;
    return [...byType.keys()]
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
      .map((type) => ({ type, options: byType.get(type)! }));
  }, [addons, allowedSet, showAll, doseOptionIds]);

  // Unified per-item MODIFIER GROUPS from the server (menu-unification). When
  // present they are the authoritative default view — group names, min/max/
  // required constraints and channel-effective prices come from the backend.
  // Options are mapped onto the flat-catalog shape (stable ids: option_id ==
  // addon_item_id) so selection/pricing/submission stay unchanged. "Show all"
  // still flips to the flat full-catalog view.
  const serverGroups = useMemo(() => {
    const raw: CatalogModifierGroup[] = item?.modifier_groups ?? [];
    const byId = new Map(addons.map((a) => [a.addon_item_id, a]));
    return raw
      // A dose group is its dial, never a list to tick.
      .filter((g) => !doseGroupIds.has(g.group_id))
      .map((g) => ({
        key: g.group_id,
        title: getTranslatedName(
          { name: g.name, name_translations: g.name_translations },
          lang,
        ),
        single: g.selection_type === "single" || g.max_selections === 1,
        min: Math.max(g.min_selections, g.is_required ? 1 : 0),
        max: g.max_selections ?? null,
        type: g.addon_type ?? "extra",
        options: g.options.map(
          (o): DeliveryAddonOption => ({
            addon_item_id: o.option_id,
            name: o.name,
            name_translations: o.name_translations,
            type: byId.get(o.option_id)?.type ?? g.addon_type ?? "extra",
            price: o.price,
            is_available: true,
          }),
        ),
      }))
      .filter((g) => g.options.length > 0);
  }, [item, addons, lang, doseGroupIds]);
  // An item that lists ANY group has its add-ons SET, even when its groups
  // hold nothing (its own empty Options group once every group was
  // detached): only its groups' options are offered — none at all when they
  // are empty — and there is no "show all". It never falls back to the org's
  // whole add-on catalog (the till's reading of the same list). Only an item
  // that lists no group (never set up in the unified model) keeps the
  // legacy allowlist view with its "show all".
  // Every option this sheet can put on a line, by id: the flat catalog, then the
  // item's groups'. A group with no add-on type (made through the API or an import)
  // is not in the flat catalog, and the server sells its options all the same.
  const optionById = useMemo(() => {
    const byId = new Map(addons.map((a) => [a.addon_item_id, a]));
    for (const g of serverGroups) for (const o of g.options) if (!byId.has(o.addon_item_id)) byId.set(o.addon_item_id, o);
    return byId;
  }, [addons, serverGroups]);
  const groupsSet = (item?.modifier_groups?.length ?? 0) > 0;
  const useServerGroups = groupsSet || (serverGroups.length > 0 && !showAll);

  // Groups whose min/max constraint the current selection breaks — the confirm
  // CTA stays disabled until every group is satisfied.
  const groupViolations = useMemo(() => {
    if (!useServerGroups) return [];
    return serverGroups.filter((g) => {
      const selected = g.options.reduce(
        (n, o) => n + (selections[o.addon_item_id] ?? 0),
        0,
      );
      return selected < g.min || (g.max != null && selected > g.max);
    });
  }, [useServerGroups, serverGroups, selections]);

  // Milk/coffee are swap selections (never searched). The generic "extra" add-ons
  // are the searchable list — the search filters ONLY those.
  const swapGroups = useMemo(() => groups.filter((g) => g.type !== "extra"), [groups]);
  const extraGroup = useMemo(() => groups.find((g) => g.type === "extra") ?? null, [groups]);
  const showAddonSearch = (extraGroup?.options.length ?? 0) > 5;

  const filteredExtraOptions = useMemo(() => {
    if (!extraGroup) return [];
    const q = addonQuery.trim().toLowerCase();
    if (!q) return extraGroup.options;
    return extraGroup.options.filter(
      (o) =>
        getTranslatedName(o, lang).toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q),
    );
  }, [extraGroup, addonQuery, lang]);

  // What each option costs on this line, as the server will charge it
  // (madar-catalog's rule, ../pricing.ts): a milk swap over the recipe's milk,
  // floored at 0. ESTIMATE ONLY — the backend prices the line at intake.
  // A channel's own price for an option replaces the rule's charge, as at intake.
  const view = useMemo(
    () => (item && showPrices ? storefrontView(item, addons, size, optionPricing) : null),
    [item, addons, size, optionPricing, showPrices],
  );
  const channelPrice = useMemo(() => channelPrices(optionPricing), [optionPricing]);
  const swapAdjustedPrice = useCallback(
    (a: DeliveryAddonOption): number | undefined =>
      channelPrice.get(a.addon_item_id) ?? (view && optionCharge(view, size, a.addon_item_id)) ?? a.price,
    [view, size, channelPrice],
  );

  // (Re)initialize whenever a fresh item/edit is opened.
  useEffect(() => {
    if (!open || !item) return;
    setAddonQuery("");
    setShowAll(false);
    const ruleOf = new Map(itemDoses(item).map((d) => [d.optionId, d.rule]));
    if (editing) {
      setSize(editing.size_label);
      const sel: AddonSelections = {};
      const dial: Record<string, number> = {};
      for (const a of editing.addons) {
        // A dose the customer dialled opens where its dial was left; one left untouched
        // follows the size again (and an optional one stays unset). Never a tick.
        if (!ruleOf.has(a.addon_item_id)) sel[a.addon_item_id] = a.quantity;
        else if (a.dose && wasDialled(a.dose, ruleOf.get(a.addon_item_id), editing.size_label)) dial[a.addon_item_id] = a.dose.ticks;
      }
      setDialled(dial);
      setSelections(sel);
      setOptionals(new Set(editing.optionals.map((o) => o.id)));
      setQty(editing.quantity);
      setNotes(editing.notes ?? "");
    } else {
      setDialled({});
      setSize(item.sizes.length > 0 ? item.sizes[0].label : null);
      // Pre-select the item's base milk (mirrors the POS _initBaseMilk): only for
      // a NEW line, only when the item declares a default and a single-select
      // milk_type option with that id actually exists in the global catalog. The
      // customer can re-tap to change/clear it; the server prices the swap delta.
      const defaultMilk = item.default_milk_addon_id;
      const hasMilkOption =
        defaultMilk != null &&
        addons.some(
          (a) =>
            a.addon_item_id === defaultMilk &&
            SINGLE_SELECT_TYPES.has(a.type) &&
            a.is_available,
        );
      setSelections(hasMilkOption ? { [defaultMilk!]: 1 } : {});
      setOptionals(new Set());
      setQty(1);
      setNotes("");
    }
  }, [open, item, editing, addons]);

  // Optionals visible for the current size (size_label null = always; else match).
  const visibleOptionals = useMemo<CatalogOptional[]>(
    () => (item ? item.optionals.filter((o) => !o.size_label || o.size_label === size) : []),
    [item, size],
  );

  // Single-select: picking one clears every sibling in `clearIds` (the group's
  // options for a server group; every option of the type for the legacy view),
  // so a hidden, previously-picked option can't linger; re-tapping the active
  // option clears it (optional swap).
  const pickSingleAmong = (addonId: string, clearIds: readonly string[]) =>
    setSelections((prev) => {
      const next = { ...prev };
      const wasActive = (prev[addonId] ?? 0) > 0;
      for (const id of clearIds) delete next[id];
      if (!wasActive) next[addonId] = 1;
      return next;
    });
  const pickSingle = (addonId: string, type: string) =>
    pickSingleAmong(
      addonId,
      addons.filter((a) => a.type === type).map((a) => a.addon_item_id),
    );

  // Multi-select (coffee_type / extra): qty stepper, 0 removes the option.
  const setMultiQty = (addonId: string, n: number) =>
    setSelections((prev) => {
      const next = { ...prev };
      if (n <= 0) delete next[addonId];
      else next[addonId] = Math.min(FIELD_LIMITS.addonQty, n);
      return next;
    });

  const toggleOptional = (id: string) =>
    setOptionals((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Build the would-be cart line (for live estimate + confirm). The surcharge
  // shown is an ESTIMATE; the backend computes the true price (incl. the milk /
  // coffee swap delta) and the confirmation shows authoritative totals.
  const draft = useMemo<CartLine | null>(() => {
    // Without prices there is no view to price with; the line is the picks.
    if (!item || (showPrices && !view)) return null;
    const picks = Object.entries(selections)
      .filter(([addonId, n]) => n > 0 && optionById.has(addonId) && !doseOptionIds.has(addonId))
      .map(([id, quantity]) => ({ id, quantity }));
    // Each dose is a pick of its option whose quantity is the dose in TICKS,
    // zero included ("none" is an answer; leaving it out would sell the size's
    // own amount). The rule settles and prices it as one line. An optional dose
    // nobody touched is no pick at all: the rule sells none of it.
    const dosePicks = doses.flatMap((d) => {
      const sold = soldOf(d);
      return sold === null ? [] : [{ id: d.optionId, quantity: sold }];
    });
    // The line as the server will make and charge it: one of each swap family
    // (the last pick, once), each priced over the recipe's own choice.
    const priced = view ? priceOptions(view, { size_label: size, options: [...picks, ...dosePicks] }) : null;
    // If the rule can't price a pick, send what was chosen at list price rather
    // than drop it: the server prices the line at intake either way.
    const pricedOk = priced && !("error" in priced) ? priced : null;
    const lines = !pricedOk
      ? picks.map((p) => ({ id: p.id, quantity: p.quantity, unit_price: optionById.get(p.id)!.price }))
      : pricedOk.options.filter((o) => !doseOptionIds.has(o.id));
    const selected: SelectedAddon[] = lines.map((o) => {
      const opt = optionById.get(o.id)!;
      return {
        addon_item_id: o.id,
        quantity: o.quantity,
        name: opt.name,
        name_translations: opt.name_translations,
        price: channelPrice.get(o.id) ?? o.unit_price,
        type: opt.type,
      };
    });
    // The doses, each ONE add-on at quantity 1 whose price is the whole dose's
    // charge: the rule's own figure, never worked out here. No figure when the
    // rule gave none that is a dose's (it could not price the line, or the
    // package is from before doses), or when the channel prices the option
    // itself: the basket's server quote then says what it costs.
    for (const d of doses) {
      const ticks = soldOf(d);
      // An optional dose nobody touched: no line, nothing sent (the server sells none).
      if (ticks === null) continue;
      const sold = pricedOk?.options.find((o) => o.id === d.optionId) as DosePriced | undefined;
      const charge = ticks === 0 ? 0 : sold?.dose && !channelPrice.has(d.optionId) ? sold.unit_price : undefined;
      selected.push({
        addon_item_id: d.optionId,
        quantity: 1,
        name: d.name,
        name_translations: d.name_translations,
        ...(showPrices && charge !== undefined ? { price: charge } : {}),
        type: d.type,
        dose: {
          ticks,
          decimals: d.rule.decimals,
          unit: d.rule.unit,
          ...(d.rule.unit_ar ? { unit_ar: d.rule.unit_ar } : {}),
          // What the basket needs to write it as the sale will: "Sugar: Mazboot (1 tsp)".
          ...(d.rule.optional ? { optional: true } : {}),
          ...(d.rule.stops?.length ? { stops: d.rule.stops } : {}),
          // Dialled (a chip, the dial, + or −), zero included: the order says it was asked for.
          ...(dialled[d.optionId] !== undefined ? { asked: true as const } : {}),
        },
      });
    }
    const opts: SelectedOptional[] = visibleOptionals
      .filter((o) => optionals.has(o.id))
      .map((o) => ({ id: o.id, name: o.name, name_translations: o.name_translations, price: o.price }));

    return {
      uid: editing?.uid ?? newUid(),
      item,
      size_label: size,
      ...(showPrices ? { base_price: itemBasePrice(item, size) } : {}),
      quantity: qty,
      addons: selected,
      optionals: opts,
      notes: notes.trim() || null,
    };
  }, [item, view, showPrices, channelPrice, optionById, selections, doses, doseOptionIds, soldOf, dialled, visibleOptionals, optionals, size, qty, notes, editing]);

  if (!item) return null;

  const unitPrice = draft && showPrices ? lineUnitPrice(draft) : 0;
  const totalPrice = unitPrice * qty;
  const description = getTranslatedDescription(item, lang);
  const hasSizes = item.sizes.length > 0;
  const fromPrice = itemBasePrice(item, null);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent showHandle={false} className="mx-auto max-h-[92dvh] max-w-[480px]">
        {/* Scrollable body — full-bleed hero, then configuration. no-scrollbar so the
            hero image reaches both edges (the scrollbar gutter was insetting it). */}
        <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
          <div className="relative">
            {/* Drag handle floats over the image (no separate background strip). */}
            <span
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-2.5 z-10 h-1.5 w-10 -translate-x-1/2 rounded-full bg-white/70"
            />
            {item.image_url ? (
              <AssetImage
                asset={assetOf(item)}
                legacyUrl={item.image_url}
                sizes="(max-width: 640px) 512px, 1600px"
                className="h-52 w-full rounded-t-lg object-cover sm:h-56"
              />
            ) : (
              <div className="flex h-40 w-full items-center justify-center rounded-t-lg bg-muted text-muted-foreground">
                <UtensilsCrossed className="size-10" />
              </div>
            )}
            <DrawerClose
              aria-label={t("common.close", "Close")}
              className="absolute end-3 top-3 flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background"
            >
              <X className="size-4" />
            </DrawerClose>
          </div>

          <div className="space-y-6 px-4 pb-5 pt-4">
            {/* Title + base price */}
            <div className="text-start">
              <div className="flex items-baseline justify-between gap-3">
                <DrawerTitle className="font-serif text-xl leading-tight">
                  {getTranslatedName(item, lang)}
                </DrawerTitle>
                {showPrices ? (
                  <span className="shrink-0 text-sm font-medium text-muted-foreground">
                    {hasSizes
                      ? t("order.menu.from", { price: fmtMoney(fromPrice) })
                      : fmtMoney(fromPrice)}
                  </span>
                ) : null}
              </div>
              {description ? (
                <DrawerDescription className="mt-1 leading-relaxed">{description}</DrawerDescription>
              ) : (
                <DrawerDescription className="sr-only">
                  {t("order.menu.customize")}
                </DrawerDescription>
              )}
            </div>

            {/* Sizes */}
            {item.sizes.length > 0 && (
              <Section title={t("order.customize.size")} required>
                <div className="flex flex-wrap gap-2">
                  {item.sizes.map((s) => (
                    <Chip key={s.label} active={size === s.label} onClick={() => setSize(s.label)}>
                      <span>{s.label}</span>
                      {showPrices ? <span className="text-xs opacity-80">{fmtMoney(s.price ?? 0)}</span> : null}
                    </Chip>
                  ))}
                </div>
              </Section>
            )}

            {/* The dose: dialled under the size, which decides where it starts. */}
            {doses.map((d) => {
              const ticks = ticksOf(d);
              // An optional dose starts untouched: "Not set", until a chip or the dial sets it.
              const unset = !!d.rule.optional && dialled[d.optionId] === undefined;
              // The top this size reaches: its own ceiling (a single up to 15 g), else the group's.
              const top = holdFor(d.rule, size, d.rule.max);
              const least = fmtTicks(holdTicks(d.rule, d.rule.min), d.rule.decimals);
              const most = fmtTicks(top, d.rule.decimals);
              const onStop = unset ? undefined : stopAt(d.rule, ticks);
              return (
                <Section key={d.groupId} title={d.title} rule={[`${least}–${most}`, unitIn(d.rule, lang)].filter(Boolean).join(" ")}>
                  <DoseDial
                    label={d.title}
                    rule={d.rule}
                    ticks={ticks}
                    max={top}
                    unset={unset}
                    caption={onStop ? stopLabel(onStop, lang) : undefined}
                    charge={draft?.addons.find((a) => a.addon_item_id === d.optionId)?.price}
                    onStep={(steps) =>
                      setDialled((prev) => ({
                        ...prev,
                        [d.optionId]: stepTicks(d.rule, prev[d.optionId] ?? startTicks(d.rule, size), steps, size),
                      }))
                    }
                  />
                  <DoseStopChips
                    label={d.title}
                    rule={d.rule}
                    stops={stopsFor(d.rule, size)}
                    active={onStop ? onStop.amount : null}
                    onPick={(amount) => setDialled((prev) => ({ ...prev, [d.optionId]: amount }))}
                    onClear={
                      d.rule.optional && !unset
                        ? () =>
                            setDialled((prev) => {
                              const { [d.optionId]: _cleared, ...rest } = prev;
                              return rest;
                            })
                        : undefined
                    }
                  />
                </Section>
              );
            })}

            {/* "Show all add-ons" — only for an item whose add-ons were never set up: its default view is its allowlist (or nothing) */}
            {!groupsSet && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  {showAll
                    ? t("order.customize.showConfigured", "Show customized options")
                    : t("order.customize.showAllAddons", "Show all add-ons")}
                </button>
              </div>
            )}

            {/* Unified modifier groups (server-authoritative constraints) */}
            {useServerGroups &&
              serverGroups.map((g) => (
                <AddonGroupSection
                  key={g.key}
                  type={g.type}
                  title={g.title}
                  single={g.single}
                  rule={
                    g.min > 0
                      ? t("order.customize.required", "Required")
                      : g.single
                        ? t("order.customize.pickOne")
                        : t("order.customize.optional")
                  }
                  options={g.options}
                  lang={lang}
                  selections={selections}
                  priceOf={swapAdjustedPrice}
                  onPickSingle={(addonId) =>
                    pickSingleAmong(
                      addonId,
                      g.options.map((o) => o.addon_item_id),
                    )
                  }
                  onSetQty={setMultiQty}
                />
              ))}

            {/* Milk / coffee — swap selections (never searched) */}
            {!useServerGroups &&
              swapGroups.map(({ type, options }) => (
                <AddonGroupSection
                  key={type}
                  type={type}
                  options={options}
                  lang={lang}
                  selections={selections}
                  priceOf={swapAdjustedPrice}
                  onPickSingle={(addonId) => pickSingle(addonId, type)}
                  onSetQty={setMultiQty}
                />
              ))}

            {/* Extra add-ons — searchable */}
            {!useServerGroups && extraGroup && (
              <div className="space-y-3">
                {showAddonSearch && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={addonQuery}
                      onChange={(e) => setAddonQuery(e.target.value)}
                      placeholder={t("order.customize.searchAddons", "Search add-ons")}
                      className="ps-9"
                      inputMode="search"
                    />
                  </div>
                )}
                {filteredExtraOptions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border/70 px-3 py-6 text-center text-sm text-muted-foreground">
                    {t("order.customize.noAddons", "No add-ons match your search.")}
                  </p>
                ) : (
                  <AddonGroupSection
                    type="extra"
                    options={filteredExtraOptions}
                    lang={lang}
                    selections={selections}
                    priceOf={swapAdjustedPrice}
                    onPickSingle={(addonId) => pickSingle(addonId, "extra")}
                    onSetQty={setMultiQty}
                  />
                )}
              </div>
            )}

            {/* Optionals */}
            {visibleOptionals.length > 0 && (
              <Section title={t("order.customize.extras")}>
                <div className="space-y-2">
                  {visibleOptionals.map((o) => {
                    const active = optionals.has(o.id);
                    return (
                      <OptionRow
                        key={o.id}
                        active={active}
                        label={getTranslatedName(o, lang)}
                        price={o.price}
                        onClick={() => toggleOptional(o.id)}
                      />
                    );
                  })}
                </div>
              </Section>
            )}

            {/* Notes — for the kitchen, so not on a menu that sends nothing there. */}
            {viewOnly ? null : (
              <Section title={t("order.customize.notes")}>
                <Textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("order.customize.notesPlaceholder")}
                  maxLength={FIELD_LIMITS.lineNotes}
                />
              </Section>
            )}
          </div>
        </div>

        {/* Sticky footer: qty stepper + add/update. No required addon validation —
            the global catalog is entirely optional, like the POS sheet. */}
        <div className="flex items-center gap-3 border-t border-border/60 bg-background px-4 py-3">
          <div className="flex items-center gap-1 rounded-full border border-border/70 p-1">
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              disabled={qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label={t("order.menu.decrease")}
            >
              <Minus className="size-4" />
            </Button>
            <span className="w-7 text-center text-sm font-bold tabular-nums">{qty}</span>
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              disabled={qty >= FIELD_LIMITS.lineQty}
              onClick={() => setQty((q) => Math.min(FIELD_LIMITS.lineQty, q + 1))}
              aria-label={t("order.menu.increase")}
            >
              <Plus className="size-4" />
            </Button>
          </div>
          {viewOnly && !showPrices ? (
            <span className="flex-1" />
          ) : viewOnly ? (
            // Nothing to add to: the price of what was picked, where the add
            // button stands when the shop is taking the order.
            <p
              aria-live="polite"
              className="flex h-10 flex-1 items-center justify-end gap-2 text-base font-semibold tabular-nums"
            >
              <span className="text-sm font-normal text-muted-foreground">
                {t("order.cart.total", "Total")}
              </span>
              {fmtMoney(totalPrice)}
            </p>
          ) : (
            <Button
              className="flex-1"
              size="lg"
              disabled={!draft || groupViolations.length > 0}
              onClick={() => draft && (onConfirm(draft), onOpenChange(false))}
            >
              {groupViolations.length > 0
                ? `${groupViolations[0].title}: ${t("order.customize.required", "Required")}`
                : !showPrices
                  ? editing
                    ? t("order.customize.update", "Update")
                    : t("order.customize.addToCart", "Add to cart")
                  : editing
                    ? t("order.customize.updateCart", { price: fmtMoney(totalPrice) })
                    : t("order.customize.addToCartPrice", { price: fmtMoney(totalPrice) })}
            </Button>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/* ── Sub-components ──────────────────────────────────────────────────────── */

function AddonGroupSection({
  type,
  options,
  lang,
  selections,
  priceOf,
  onPickSingle,
  onSetQty,
  title: titleOverride,
  single: singleOverride,
  rule: ruleOverride,
}: {
  type: string;
  options: DeliveryAddonOption[];
  lang: string;
  selections: AddonSelections;
  priceOf: (opt: DeliveryAddonOption) => number | undefined;
  onPickSingle: (addonId: string) => void;
  onSetQty: (addonId: string, n: number) => void;
  /** Server-group overrides (unified model): authored name + constraints. */
  title?: string;
  single?: boolean;
  rule?: string;
}) {
  const { t } = useTranslation();
  const showPrices = useShowPrices();
  const single = singleOverride ?? SINGLE_SELECT_TYPES.has(type);
  const title =
    titleOverride ?? t(`order.customize.addonType.${type}`, addonTypeFallback(type));
  const rule =
    ruleOverride ??
    (single ? t("order.customize.pickOne") : t("order.customize.optional"));

  return (
    <Section title={title} rule={rule}>
      <div className={cn(single ? "flex flex-wrap gap-2" : "space-y-2")}>
        {options.map((opt) => {
          const qn = selections[opt.addon_item_id] ?? 0;
          const active = qn > 0;
          const price = priceOf(opt) ?? 0;
          if (single) {
            return (
              <Chip
                key={opt.addon_item_id}
                active={active}
                onClick={() => onPickSingle(opt.addon_item_id)}
              >
                <span>{getTranslatedName(opt, lang)}</span>
                {showPrices && price > 0 && <span className="text-xs opacity-80">+{fmtMoney(price)}</span>}
              </Chip>
            );
          }
          return (
            <AddonQtyRow
              key={opt.addon_item_id}
              option={opt}
              price={price}
              lang={lang}
              qty={qn}
              onIncrease={() => onSetQty(opt.addon_item_id, qn + 1)}
              onDecrease={() => onSetQty(opt.addon_item_id, qn - 1)}
              onToggle={() => onSetQty(opt.addon_item_id, qn > 0 ? 0 : 1)}
            />
          );
        })}
      </div>
    </Section>
  );
}

function AddonQtyRow({
  option,
  price,
  lang,
  qty,
  onIncrease,
  onDecrease,
  onToggle,
}: {
  option: DeliveryAddonOption;
  price: number;
  lang: string;
  qty: number;
  onIncrease: () => void;
  onDecrease: () => void;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const showPrices = useShowPrices();
  const active = qty > 0;
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors",
        active ? "border-brand/40 bg-brand/5" : "border-border/70",
      )}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-start"
        onClick={onToggle}
      >
        <span
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-md border",
            active ? "border-brand bg-brand text-brand-foreground" : "border-border",
          )}
        >
          {active && <Check className="size-3.5" />}
        </span>
        <span className="min-w-0 flex-1">
          <OverflowText className="block text-sm font-medium">{getTranslatedName(option, lang)}</OverflowText>
        </span>
      </button>
      {showPrices ? (
        <span className="shrink-0 text-xs font-medium text-muted-foreground">
          {price > 0 ? `+${fmtMoney(price)}` : t("order.customize.noCharge")}
        </span>
      ) : null}
      {active && (
        <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-border/70">
          <Button
            variant="ghost"
            size="icon-xs"
            className="rounded-full"
            onClick={onDecrease}
            aria-label={t("order.menu.decrease")}
          >
            <Minus className="size-3" />
          </Button>
          <span className="w-5 text-center text-xs font-bold tabular-nums">{qty}</span>
          <Button
            variant="ghost"
            size="icon-xs"
            className="rounded-full"
            onClick={onIncrease}
            aria-label={t("order.menu.increase")}
          >
            <Plus className="size-3" />
          </Button>
        </div>
      )}
    </div>
  );
}

function OptionRow({
  active,
  label,
  price,
  onClick,
}: {
  active: boolean;
  label: string;
  price?: number;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  const showPrices = useShowPrices();
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors",
        active ? "border-brand/40 bg-brand/5" : "border-border/70 hover:border-brand/30",
      )}
    >
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-md border",
          active ? "border-brand bg-brand text-brand-foreground" : "border-border",
        )}
      >
        {active && <Check className="size-3.5" />}
      </span>
      <OverflowText className="min-w-0 flex-1 text-sm font-medium">{label}</OverflowText>
      {showPrices ? (
        <span className="shrink-0 text-xs font-medium text-muted-foreground">
          {(price ?? 0) > 0 ? `+${fmtMoney(price ?? 0)}` : t("order.customize.noCharge")}
        </span>
      ) : null}
    </button>
  );
}

function Section({
  title,
  required,
  rule,
  children,
}: {
  title: string;
  required?: boolean;
  rule?: string;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold">{title}</h3>
        <div className="flex items-center gap-2 text-[11px]">
          {rule && <span className="text-muted-foreground">{rule}</span>}
          {required && (
            <span className="rounded-full bg-brand/10 px-2 py-0.5 font-semibold uppercase tracking-wide text-brand">
              {t("order.customize.required")}
            </span>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

function Chip({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-[color,background-color,border-color,box-shadow]",
        active
          ? "border-brand bg-brand text-brand-foreground shadow-sm"
          : "border-border/70 bg-card hover:border-brand/40",
        disabled && "cursor-not-allowed opacity-40",
      )}
    >
      {children}
    </button>
  );
}

/** Humanize an unknown addon type when no i18n key exists (e.g. "milk_type" → "Milk"). */
function addonTypeFallback(type: string): string {
  const base = type.endsWith("_type") ? type.slice(0, -"_type".length) : type;
  return base.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
