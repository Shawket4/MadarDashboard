import { useEffect, useMemo, useRef, useState } from "react";
import { AssetImage, assetOf } from "@/components/app/asset-image";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BadgePercent, ChevronRight, Clock, Plus, Search, UtensilsCrossed } from "lucide-react";

import { usePublicMenu } from "@/data/api/generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { fmtMoney, rateOf } from "@/lib/format";
import { fractionToPercent } from "@/features/orgs/tax-rate";
import { getTranslatedName, getTranslatedDescription } from "@/lib/translation";
import { DISTANCE, recipes, Stagger, usePop } from "@/lib/motion";

import { useGrowSignal } from "@/features/public-shell/motion";
import i18n from "@/i18n";

import type { Channel, CartLine, CatalogItem as DeliveryMenuItem, CatalogMenu } from "../types";
import { itemVariants } from "../variants";
import { useShowPrices } from "../price-mode";
import { ItemCustomizer } from "./item-customizer";
import { ComboCustomizer } from "./combo-customizer";
import { isCombo } from "../combo";
import { itemBasePrice } from "../utils";
import { inItemOrder, inMenuOrder } from "../menu-order";
import { useHeaderHeight } from "@/features/public-shell/use-header-height";
import { OverflowText } from "@/components/ui/overflow-text";

interface MenuStepProps {
  branchId: string;
  /** A delivery channel, or `dine_in`: the read-only menu of a shop that takes
   *  no online orders (the backend serves it only as a preview). */
  channel: Channel | "dine_in";
  /**
   * A menu supplied by the caller instead of fetched here.
   *
   * The table-ordering page reads a DIFFERENT menu — the dine-in one, from
   * `/public/tables/{id}/menu` — because a table's order settles as a dine-in
   * bill and a delivery channel's prices would quote the customer one number
   * and charge them another. Everything below this line renders the same
   * either way, which is the point: one menu surface, two sources.
   */
  menu?: CatalogMenu;
  /**
   * What the empty state says when there is nothing to show. Defaults to the
   * delivery wording; a table's menu is not a delivery menu and must not say
   * so to someone sitting in the shop.
   */
  emptyHint?: string;
  /** count per menu_item_id, for the little badge on item cards. */
  countByItem: Record<string, number>;
  onAdd: (line: CartLine) => void;
  /** Search query (lifted to the page so the desktop header can drive it). */
  query: string;
  onQueryChange: (q: string) => void;
  /** Desktop 3rd pane: the persistent cart panel (xl+). */
  cartSlot?: ReactNode;
  /** Read-only browse: show the menu (prices) but no add-to-cart / customizer. */
  browseOnly?: boolean;
  /** Browse CTA — leave the preview to choose how to order. */
  onExitBrowse?: () => void;
  /** Browse: whether the branch is taking orders right now. The banner says
   *  "we're closed" only when it really is. */
  open?: boolean;
  /** Browse of a shop that takes no online orders: the menu to read, nothing
   *  to add — no customizer, no way to an order that could never be placed. */
  readOnly?: boolean;
  /**
   * The shop's MENU (`/menu`), not a preview inside the ordering flow: no
   * browse banner, no add buttons. When the branch does take orders,
   * `onOrder` puts one slim "Order now" bar above the list instead.
   */
  menuMode?: boolean;
  onOrder?: () => void;
}

interface Group {
  id: string;
  name: string;
  items: DeliveryMenuItem[];
}

export function MenuStep({ branchId, channel, menu, emptyHint, countByItem, onAdd, query, onQueryChange, cartSlot, browseOnly, onExitBrowse, open, readOnly, menuMode, onOrder }: MenuStepProps) {
  const { t } = useTranslation();
  const lang = i18n.resolvedLanguage ?? i18n.language ?? "en";
  const showPrices = useShowPrices();
  const fetched = usePublicMenu(
    branchId,
    { channel, preview: browseOnly || undefined },
    // A caller that brought its own menu must not also fire this query: it
    // would ask for a channel menu the shop may not even have enabled.
    { query: { enabled: !menu } },
  );
  const { data, isLoading, isError }: { data?: CatalogMenu; isLoading: boolean; isError: boolean } = menu
    ? { data: menu, isLoading: false, isError: false }
    : fetched;
  const channelLabel =
    channel === "in_mall"
      ? t("order.channel.inMall", "In-mall")
      : channel === "umbrella"
        ? t("order.channel.umbrella", "To my umbrella")
        : channel === "pickup"
          ? t("order.channel.pickup", "Pickup")
          : channel === "dine_in"
            ? t("order.channel.dineIn", "Dine in")
            : t("order.channel.outside", "Delivery");

  const [active, setActive] = useState<DeliveryMenuItem | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);

  const groups = useMemo<Group[]>(() => buildGroups(data, lang, query), [data, lang, query]);

  // Desktop category rail: scroll-to on click + a lightweight scrollspy that
  // tracks whichever section sits near the top of the viewport.
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const [activeCat, setActiveCat] = useState<string | null>(null);

  // Mobile/tablet: the category bar sticks under the page header, and follows
  // the section being read — scrolled sideways so its chip stays in view.
  const headerH = useHeaderHeight();
  const barRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // A section lands under the header AND the sticky bar, not behind them. The
  // bar measures 0 where it is hidden (desktop, where the rail does this job).
  // A tapped category is the answer until the scroll it started settles: the
  // spy would otherwise re-pick whatever the smooth scroll passes, and a last
  // section too short to reach the top of the window would never be picked.
  const spyPaused = useRef(false);
  const scrollToCat = (id: string) => {
    const el = sectionRefs.current[id];
    if (!el) return;
    setActiveCat(id);
    spyPaused.current = true;
    const resume = () => {
      spyPaused.current = false;
      window.removeEventListener("scrollend", resume);
    };
    window.addEventListener("scrollend", resume);
    window.setTimeout(resume, 1200); // no `scrollend` (older Safari), or nothing to scroll
    const covered = headerH + (barRef.current?.offsetHeight ?? 0) + 12;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - covered, behavior: "smooth" });
  };

  useEffect(() => {
    const bar = barRef.current;
    const chip = activeCat ? chipRefs.current[activeCat] : null;
    if (!bar || !chip || bar.offsetHeight === 0) return;
    // Relative, so it reads the same in RTL, where scrollLeft counts backwards.
    const b = bar.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    bar.scrollBy({ left: c.left + c.width / 2 - (b.left + b.width / 2), behavior: "smooth" });
  }, [activeCat]);

  useEffect(() => {
    const els = groups
      .map((g) => sectionRefs.current[g.id])
      .filter((el): el is HTMLElement => el != null);
    if (els.length === 0) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (spyPaused.current) return;
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActiveCat(top.target.getAttribute("data-cat"));
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [groups]);

  if (isLoading) {
    return (
      <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-[84px] w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Empty
        title={t("order.menu.unavailable")}
        hint={t("order.menu.unavailableHint")}
      />
    );
  }

  if (data.items.length === 0) {
    return (
      <Empty
        title={t("order.menu.empty")}
        hint={emptyHint ?? t("order.menu.emptyHint")}
      />
    );
  }

  const openItem = (item: DeliveryMenuItem) => {
    // Cart-building is allowed even in browse mode (closed branch preview): the
    // customer can fill a cart now and check out the moment a channel reopens.
    // On a menu with no cart (`readOnly`, `menuMode`) the same sheet opens to
    // look: the real options, and what the drink comes to with them.
    setActive(item);
    setCustomizerOpen(true);
  };

  const noResults = query.trim() && groups.every((g) => g.items.length === 0);

  // One fluid 3-pane grid: [rail | menu | cart]. The rail only takes a column
  // when there are multiple categories; the cart column only at xl, and only
  // when a cart slot exists (browse mode has none — don't reserve dead space).
  const showRail = !noResults && groups.length > 1;
  const hasCart = !!cartSlot;
  const gridClass = cn(
    "lg:grid lg:items-start lg:gap-8",
    showRail
      ? hasCart
        ? "lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_24rem]"
        : "lg:grid-cols-[15rem_minmax(0,1fr)]"
      : hasCart
        ? "xl:grid-cols-[minmax(0,1fr)_24rem]"
        : "",
  );

  return (
    <>
      <div className={gridClass}>
        {/* Rail — lg+, only when there are multiple categories.

            Bounded and scrollable: unbounded, a shop with thirty categories
            grew this rail past the bottom of the window, and because it is
            `sticky` the overflow could not be reached by scrolling the page —
            the last categories were simply unreachable. */}
        {showRail && (
          <aside className="sticky top-[72px] hidden max-h-[calc(100dvh-6rem)] flex-col self-start lg:flex">
            <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {t("order.menu.categories", "Categories")}
            </p>
            <nav className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto pb-2">
              {groups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => scrollToCat(group.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm transition-colors",
                    activeCat === group.id
                      ? "bg-brand/10 font-medium text-brand"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <span className="truncate">
                    {group.id === "__other__" ? t("order.menu.other") : group.name}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums opacity-70">{group.items.length}</span>
                </button>
              ))}
            </nav>
          </aside>
        )}

        {/* Center column */}
        <div className="min-w-0 space-y-4 lg:space-y-6">
          {/* Browse-only banner: we're closed, this is a read-only preview. */}
          {menuMode && onOrder ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-brand/5 p-3 ps-4">
              <p className="text-sm font-medium">
                {open
                  ? t("order.menuMode.orderPrompt", "Want it now? Order for pickup or delivery.")
                  : t("order.menuMode.closedPrompt", "We're closed right now — ordering reopens when we're back.")}
              </p>
              {open ? (
                <Button variant="brand" size="sm" className="shrink-0" onClick={onOrder}>
                  {t("order.menuMode.orderNow", "Order now")}
                </Button>
              ) : null}
            </div>
          ) : null}
          {browseOnly && !menuMode && (
            <div className="flex flex-col gap-3 rounded-2xl border border-brand/30 bg-brand/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Clock className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-serif text-base font-semibold leading-tight">
                    {readOnly
                      ? t("order.browse.menuTitle", "Our menu")
                      : open
                        ? t("order.browse.viewingTitle", "You're viewing our menu")
                        : t("order.browse.bannerTitle", "We're closed right now")}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {readOnly
                      ? t("order.browse.menuOnlyBody", "Order at the counter — these are our prices.")
                      : open
                        ? t("order.browse.viewingBody", "Ready? Start your order and choose how you'd like it.")
                        : t("order.browse.bannerBody", "You're previewing the menu — ordering reopens when we're back.")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground/80">
                    {t("order.browse.priceNote", { channel: channelLabel, defaultValue: "Prices shown for {{channel}}" })}
                  </p>
                </div>
              </div>
              {onExitBrowse && !readOnly && (
                <Button variant="brand" size="sm" className="shrink-0 self-start sm:self-center" onClick={onExitBrowse}>
                  {open ? t("order.browse.start", "Start your order") : t("order.browse.exit", "See how to order")}
                </Button>
              )}
            </div>
          )}

          {/* Search — mobile + tablet (xl puts it in the header) */}
          <div className="relative xl:hidden">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={t("order.menu.search")}
              className="ps-9 rounded-full"
              inputMode="search"
            />
          </div>

          {/* Category pills — mobile only (desktop uses the rail). Sticky under
              the header for the whole menu, like the rail beside it. */}
          {!noResults && groups.length > 1 && (
            <div
              ref={barRef}
              style={{ top: headerH }}
              className="no-scrollbar sticky z-10 -mx-4 flex gap-2 overflow-x-auto border-b border-border/60 bg-background/90 px-4 py-2 backdrop-blur-md lg:hidden"
            >
              {groups.map((group) => (
                <button
                  key={group.id}
                  ref={(el) => {
                    chipRefs.current[group.id] = el;
                  }}
                  type="button"
                  onClick={() => scrollToCat(group.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    activeCat === group.id
                      ? "border-brand bg-brand text-brand-foreground"
                      : "border-border/70 bg-card text-muted-foreground",
                  )}
                >
                  {group.id === "__other__" ? t("order.menu.other") : group.name}
                </button>
              ))}
            </div>
          )}

          {/* Channel discount */}
          {showPrices && data.discount && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-sm font-semibold text-success">
              <BadgePercent className="size-4" />
              {data.discount.dtype === "percentage"
                ? t("order.menu.discountPct", {
                    defaultValue: "{{value}}% off your order",
                    value: fractionToPercent(rateOf(data.discount)),
                  })
                : t("order.menu.discountFixed", {
                    defaultValue: "{{value}} off your order",
                    value: fmtMoney(rateOf(data.discount)),
                  })}
            </div>
          )}

          {/* Sections */}
          {noResults ? (
            <Empty title={t("order.menu.noResults", { query })} />
          ) : (
            <Stagger
              register="brand"
              recipe={recipes.rise("brand", DISTANCE.md)}
              // Headings and cards on screen arrive in reading order.
              selector=":scope > section > :first-child, :scope > section li"
              className="space-y-6"
            >
              {groups.map((group) => (
                <section
                  key={group.id}
                  data-cat={group.id}
                  ref={(el) => {
                    sectionRefs.current[group.id] = el;
                  }}
                  className="scroll-mt-[72px]"
                >
                  <div className="mb-3 flex items-baseline justify-between gap-2">
                    <h2 className="font-serif text-lg leading-tight">
                      {group.id === "__other__" ? t("order.menu.other") : group.name}
                    </h2>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {t("order.menu.itemCount", {
                        count: group.items.length,
                        defaultValue: "{{count}} items",
                      })}
                    </span>
                  </div>
                  <ul
                    className="grid grid-cols-1 gap-2.5 md:grid-cols-2 2xl:grid-cols-3"
                  >
                    {group.items.map((item) => (
                      <li key={item.id} className="h-full">
                        <MenuCard
                          item={item}
                          lang={lang}
                          count={countByItem[item.id] ?? 0}
                          onOpen={() => openItem(item)}
                          readOnly={readOnly || menuMode}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </Stagger>
          )}
        </div>

        {/* Cart — persistent 3rd pane (xl+) */}
        {cartSlot && (
          <aside className="sticky top-[72px] hidden self-start xl:block">{cartSlot}</aside>
        )}
      </div>

      {/* A combo has slots to fill, not add-ons: it gets its own picker. */}
      <ItemCustomizer
        item={isCombo(active) ? null : active}
        addons={data.addons}
        optionPricing={data.option_pricing}
        open={customizerOpen && !isCombo(active)}
        onOpenChange={setCustomizerOpen}
        onConfirm={onAdd}
        viewOnly={readOnly || menuMode}
      />
      <ComboCustomizer
        item={isCombo(active) ? active : null}
        open={customizerOpen && isCombo(active)}
        onOpenChange={setCustomizerOpen}
        onConfirm={onAdd}
        viewOnly={readOnly || menuMode}
      />
    </>
  );
}

function MenuCard({
  item,
  lang,
  count,
  onOpen,
  readOnly = false,
}: {
  item: DeliveryMenuItem;
  lang: string;
  count: number;
  onOpen: () => void;
  /** A menu to read: tapping opens the item to look, so no add button on the card. */
  readOnly?: boolean;
}) {
  const { t } = useTranslation();
  const showPrices = useShowPrices();
  const badge = useRef<HTMLSpanElement>(null);
  // Added to the cart: the bubble pops.
  usePop(badge, useGrowSignal(count));
  const hasSizes = item.sizes.length > 0;
  const fromPrice = showPrices ? itemBasePrice(item, null) : 0;
  const description = getTranslatedDescription(item, lang);
  // What the customer will choose between, named before the card is opened.
  const variants = itemVariants(item, lang);

  const inner = (
    <>
      {item.image_url ? (
        <AssetImage
          asset={assetOf(item)}
          legacyUrl={item.image_url}
          sizes="128px"
          className="size-[60px] shrink-0 rounded-xl object-cover"
        />
      ) : (
        <span className="flex size-[60px] shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <UtensilsCrossed className="size-6" />
        </span>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <OverflowText className="font-medium">{getTranslatedName(item, lang)}</OverflowText>
          {isCombo(item) ? (
            <span className="shrink-0 rounded-full bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
              {t("order.combo.badge", "Combo")}
            </span>
          ) : null}
        </span>
        {variants.length > 0 ? (
          <span data-testid="menu-card-variants" dir="auto" className="mt-0.5 truncate text-xs font-medium text-foreground/80">
            {variants.join(" · ")}
          </span>
        ) : null}
        {description && (
          <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{description}</span>
        )}
        {showPrices ? (
          <span className="mt-1 text-sm font-semibold text-brand">
            {hasSizes ? t("order.menu.from", { price: fmtMoney(fromPrice) }) : fmtMoney(item.price ?? 0)}
          </span>
        ) : null}
      </div>
    </>
  );

  return (
    <button
      type="button"
      onClick={onOpen}
      data-press="brand"
      className={cn(
        "group flex h-full w-full items-center gap-3 rounded-2xl border border-border/70 bg-card p-2.5 text-start shadow-sm transition-[color,background-color,border-color,box-shadow]",
        "hover:border-brand/40 hover:shadow-md",
      )}
    >
      {inner}

      {readOnly ? (
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
        />
      ) : (
        <span ref={badge} className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground shadow-sm">
          {count > 0 ? (
            <span className="text-xs font-bold tabular-nums">{count}</span>
          ) : (
            <Plus className="size-4" />
          )}
        </span>
      )}
    </button>
  );
}

function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border/70 px-6 py-12 text-center">
      <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <UtensilsCrossed className="size-6" />
      </span>
      <p className="font-semibold">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

function buildGroups(menu: CatalogMenu | undefined, lang: string, query: string): Group[] {
  if (!menu) return [];
  const q = query.trim().toLowerCase();
  const match = (item: DeliveryMenuItem) =>
    !q ||
    getTranslatedName(item, lang).toLowerCase().includes(q) ||
    item.name.toLowerCase().includes(q) ||
    (item.description ?? "").toLowerCase().includes(q);

  // The menu's order in the reader's language: by category, then A to Z by
  // the name they read (the server's order is the English reader's).
  const byCat = new Map<string, DeliveryMenuItem[]>();
  const uncategorized: DeliveryMenuItem[] = [];
  for (const item of inItemOrder(menu.items, menu.categories, lang)) {
    if (!match(item)) continue;
    if (item.category_id) {
      const list = byCat.get(item.category_id) ?? [];
      list.push(item);
      byCat.set(item.category_id, list);
    } else {
      uncategorized.push(item);
    }
  }

  // The POS's order, in the reader's language (the server sends the English
  // reader's; an Arabic name can break a tie the other way).
  const groups: Group[] = [];
  for (const cat of inMenuOrder(menu.categories, lang)) {
    const items = byCat.get(cat.id) ?? [];
    if (items.length > 0) {
      groups.push({ id: cat.id, name: getTranslatedName(cat, lang), items });
    }
  }
  if (uncategorized.length > 0) {
    groups.push({ id: "__other__", name: "", items: uncategorized });
  }
  return groups;
}
