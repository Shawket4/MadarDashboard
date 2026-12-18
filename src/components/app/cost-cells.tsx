import { Link } from "@/components/app/link";
import { useTranslation } from "react-i18next";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtMoney, fmtPercent } from "@/lib/format";
import { BAND_STYLE, foodCostBand } from "@/lib/recipe-cost";
import { rules } from "@/lib/rules";
import type { AddonCost, SkuCost } from "@/data/api/generated/models";
import { keepScopeWith } from "@/data/scope/list-search";

const BAND_ICON = { good: CheckCircle2, fair: AlertTriangle, poor: AlertCircle };

/** A complete cost's food-cost share of its price, coloured by its band (green < 30 %, amber ≤ 40 %, red above). */
function FoodCostChip({ cost, price }: { cost: number; price: number }) {
  const band = foodCostBand(cost, price);
  const margin = rules.margin(price, cost);
  if (!band || margin == null) return null;
  const Icon = BAND_ICON[band];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-semibold tabular", BAND_STYLE[band].chip)}>
      <Icon className="size-3 shrink-0" />
      {fmtPercent(1 - margin)}
    </span>
  );
}

/** Warning link for cost_missing rows, deep-linking to that item/add-on in recipes.
 *  With `text`, the words are shown beside the icon: a phone has no hover, so a
 *  bare icon with a title tells a tablet or phone user nothing. */
function CostMissingLink({ itemId, addonId, text }: { itemId?: string; addonId?: string; text?: string }) {
  const { t } = useTranslation();
  const search = itemId ? { item: itemId } : addonId ? { addon: addonId } : undefined;
  const fix = t("menu.costMissingFix", "Some ingredient costs are missing — open recipes to fix");
  return (
    <Link
      to="/menu/recipes"
      search={keepScopeWith(search ?? {}) as never}
      onClick={(e) => e.stopPropagation()}
      title={fix}
      aria-label={text ?? fix}
      className="inline-flex items-center gap-1 text-warning hover:text-warning/80"
    >
      <AlertTriangle className="size-3.5 shrink-0" />
      {text ? <span className="underline underline-offset-2">{text}</span> : null}
    </Link>
  );
}

/** "Food cost" above the rows, where nothing else says what they are (the cards;
 *  a table has its column header). */
function CostTitle() {
  const { t } = useTranslation();
  return <div className="text-xs font-medium text-muted-foreground">{t("menu.foodCostTitle", "Food cost")}</div>;
}

/** The menu card's size list (owner, 2026-12-13: "these should be size price not
 *  costs"): each size with ITS price, and the food-cost chip beside it only when the
 *  cost is known. No cost warnings here; a missing cost is fixed on the Recipes page.
 *  One size says nothing (the card's Price already shows it). */
export function ItemSizePrices({ skus }: { skus: SkuCost[] }) {
  const { t } = useTranslation();
  if (skus.length <= 1) return null;
  return (
    <div className="space-y-0.5">
      <div className="text-xs font-medium text-muted-foreground">{t("menu.sizePricesTitle", "Sizes")}</div>
      {skus.map((sku) => (
        <div key={sku.size_label} className="flex items-center gap-1.5 text-xs">
          <span className="text-muted-foreground">{sku.size_label}</span>
          <span className="tabular font-medium">{fmtMoney(sku.price)}</span>
          {sku.cost != null && !sku.cost_missing ? <FoodCostChip cost={sku.cost} price={sku.price} /> : null}
        </div>
      ))}
    </div>
  );
}

/** Cost / margin cell for an addon item. Same words as the item cell. */
export function AddonCostCell({ cost, titled = false, hideUnknown = false }: { cost: AddonCost | undefined; titled?: boolean; hideUnknown?: boolean }) {
  const { t } = useTranslation();
  if (!cost) return hideUnknown ? null : <span className="text-xs text-muted-foreground">—</span>;
  const unknown = cost.cost == null || cost.cost_missing;
  if (unknown && hideUnknown) return null;
  return (
    <div className="space-y-0.5">
      {titled ? <CostTitle /> : null}
      <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
        {cost.cost != null ? (
          <span className="tabular">{fmtMoney(cost.cost)}</span>
        ) : (
          <span className="text-muted-foreground">{t("menu.costNotSet", "Not set")}</span>
        )}
        {!unknown ? <FoodCostChip cost={cost.cost as number} price={cost.price} /> : null}
        {cost.cost_missing ? (
          <CostMissingLink addonId={cost.addon_item_id} text={cost.cost == null ? t("menu.setIngredientCosts", "Set ingredient costs") : undefined} />
        ) : null}
      </div>
    </div>
  );
}
