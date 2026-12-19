/* eslint-disable */
// @ts-nocheck

/**
 * `PATCH /price-lines/{id}`: a field left out is unchanged; a nullable field
 * sent as `null` is cleared.
 */
export interface UpdatePriceLineRequest {
  /** @nullable */
  is_active?: boolean | null;
  /** @nullable */
  lead_days?: number | null;
  /** @nullable */
  min_qty?: number | null;
  /** @nullable */
  price_exact?: number | null;
  /** @nullable */
  priority?: number | null;
  /** @nullable */
  purchase_unit?: string | null;
  /** @nullable */
  supplier_code?: string | null;
  /** @nullable */
  units_per_purchase_unit?: number | null;
  /** @nullable */
  valid_from?: string | null;
  /** @nullable */
  valid_to?: string | null;
}
