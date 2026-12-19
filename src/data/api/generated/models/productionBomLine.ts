/* eslint-disable */
// @ts-nocheck

export interface ProductionBomLine {
  id: string;
  /** The input is itself a made item (a prep item). */
  is_producible: boolean;
  /** @nullable */
  line_cost?: number | null;
  name: string;
  org_ingredient_id: string;
  position: number;
  quantity: number;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
}
