/* eslint-disable */
// @ts-nocheck
import type { AddonSalesRowAddonNameTranslations } from './addonSalesRowAddonNameTranslations';

export interface AddonSalesRow {
  addon_item_id: string;
  addon_name: string;
  addon_name_translations: AddonSalesRowAddonNameTranslations;
  addon_type: string;
  /**
     * How many were sold, per unit: a line of 3 lattes with the add-on once
     * counts 3 (each add-on row × its line's quantity), like `revenue`.
     */
  quantity_sold: number;
  revenue: number;
}
