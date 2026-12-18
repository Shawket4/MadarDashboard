/* eslint-disable */
// @ts-nocheck
import type { AddonSalesRowAddonNameTranslations } from './addonSalesRowAddonNameTranslations';
import type { AddonSalesRowGroupNameTranslations } from './addonSalesRowGroupNameTranslations';

export interface AddonSalesRow {
  addon_item_id: string;
  addon_name: string;
  addon_name_translations: AddonSalesRowAddonNameTranslations;
  addon_type: string;
  /**
     * DOSE rows only: the group's decimals (a tick is 10^-decimals of the unit).
     * @nullable
     */
  dose_decimals?: number | null;
  /**
     * DOSE rows only: the total amount dialled over every unit sold, in the
     * group's ticks (amount x 10^`dose_decimals`). Every amount of one dose
     * option merges into one row.
     * @nullable
     */
  dose_ticks?: number | null;
  /**
     * DOSE rows only: the group's unit word ("g", "ml").
     * @nullable
     */
  dose_unit?: string | null;
  /**
     * DOSE rows only: the unit's Arabic word, when the group sets one.
     * @nullable
     */
  dose_unit_ar?: string | null;
  /**
     * The choice (modifier group) the row was sold under: the group recorded
     * on the sale, else the option's current group. Null for an option
     * deleted before choices were recorded: the row stays name-only.
     * @nullable
     */
  group_id?: string | null;
  /**
     * That group's current name.
     * @nullable
     */
  group_name?: string | null;
  /**
     * That group's current name in each language.
     * @nullable
     */
  group_name_translations?: AddonSalesRowGroupNameTranslations;
  /**
     * How many were sold, per unit: a line of 3 lattes with the add-on once
     * counts 3 (each add-on row × its line's quantity), like `revenue`.
     */
  quantity_sold: number;
  revenue: number;
}
