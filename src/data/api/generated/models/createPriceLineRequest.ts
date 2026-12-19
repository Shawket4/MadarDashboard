/* eslint-disable */
// @ts-nocheck

/**
 * `POST /orgs/{org}/price-lines`.
 */
export interface CreatePriceLineRequest {
  /**
     * Makes a retried create idempotent.
     * @nullable
     */
  client_ref?: string | null;
  /** @nullable */
  lead_days?: number | null;
  /**
     * Default 0.
     * @nullable
     */
  min_qty?: number | null;
  org_ingredient_id: string;
  /** Piastres per purchase unit. */
  price_exact: number;
  /**
     * Default 1.
     * @nullable
     */
  priority?: number | null;
  purchase_unit: string;
  /** @nullable */
  supplier_code?: string | null;
  supplier_id: string;
  /**
     * The server derives it for a known unit, or from the item's pack, as a
     * PO line does.
     * @nullable
     */
  units_per_purchase_unit?: number | null;
  /** @nullable */
  valid_from?: string | null;
  /** @nullable */
  valid_to?: string | null;
}
