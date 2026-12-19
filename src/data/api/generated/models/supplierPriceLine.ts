/* eslint-disable */
// @ts-nocheck

/**
 * One supplier price line (`GET /orgs/{org}/price-lines`).
 */
export interface SupplierPriceLine {
  created_at: string;
  id: string;
  /** @nullable */
  ingredient_name?: string | null;
  is_active: boolean;
  /** @nullable */
  lead_days?: number | null;
  /** In the purchase unit. */
  min_qty: number;
  org_id: string;
  org_ingredient_id: string;
  /** Piastres per purchase unit (8 dp). */
  price_exact: number;
  priority: number;
  purchase_unit: string;
  /** @nullable */
  supplier_code?: string | null;
  supplier_id: string;
  /** @nullable */
  supplier_name?: string | null;
  /**
     * The item's stock unit.
     * @nullable
     */
  unit?: string | null;
  /** Stock units per purchase unit. */
  units_per_purchase_unit: number;
  updated_at: string;
  /** @nullable */
  valid_from?: string | null;
  /** @nullable */
  valid_to?: string | null;
}
