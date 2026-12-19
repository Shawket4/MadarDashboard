/* eslint-disable */
// @ts-nocheck

export interface ShortageRow {
  name: string;
  need: number;
  on_hand: number;
  /** @nullable */
  order_id?: string | null;
  org_ingredient_id: string;
  output_item_id: string;
  output_name: string;
  /** @nullable */
  reference?: string | null;
  short: number;
  unit: string;
}
