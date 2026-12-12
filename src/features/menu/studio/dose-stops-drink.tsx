import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import {
  deleteMenuItemDoseStops,
  getGetMenuItemDosesQueryKey,
  getListBranchDoseStopsQueryKey,
  putMenuItemDoseStops,
} from "@/data/api/generated/api";
import type { ItemDose } from "@/data/api/generated/models";

import { StopsOverride, useSourceLabel } from "../groups/dose-stops-editor";

interface Props {
  itemId: string;
  dose: ItemDose;
  readOnly: boolean;
}

/**
 * This drink's own named stops on a dose dial, over the organisation's (and
 * any branch's: a drink's own list wins at every branch). Saved on its own
 * (`PUT|DELETE /menu-items/{id}/doses/{gid}/stops`), like the per-size
 * amounts beside it; both answer the item's doses, so no second read. A
 * server from before named stops answers no `stops_source`, and has no such
 * routes: then there is nothing to show.
 */
export function DoseStopsForDrink({ itemId, dose, readOnly }: Props) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const sourceLabel = useSourceLabel();
  if (dose.stops_source === undefined) return null;
  const stops = dose.stops ?? [];
  const source = dose.stops_source;
  const take = (fresh: ItemDose[]) => {
    qc.setQueryData(getGetMenuItemDosesQueryKey(itemId), fresh);
    // Every branch's "N drinks keep their own stops" counts this drink.
    void qc.invalidateQueries({ queryKey: getListBranchDoseStopsQueryKey() });
  };

  return (
    <div className="mt-3 border-t pt-3">
      <StopsOverride
        rule={dose.rule}
        stops={stops}
        own={source === "drink"}
        sourceLabel={sourceLabel(source, stops.length === 0)}
        help={t("menu.dose.stops.drinkHelp", "This drink's own stops win at every branch.")}
        ownLabel={t("menu.dose.stops.ownDrink", "Give this drink its own stops")}
        resetLabel={t("menu.dose.stops.resetDrink", "Remove this drink's own stops")}
        resetHelp={t(
          "menu.dose.stops.resetDrinkHelp",
          "The drink then shows the branch's stops where a branch has its own, else the organisation's.",
        )}
        onSave={async (list) => take(await putMenuItemDoseStops(itemId, dose.group_id, { stops: list }))}
        onReset={async () => take(await deleteMenuItemDoseStops(itemId, dose.group_id))}
        readOnly={readOnly}
      />
    </div>
  );
}
