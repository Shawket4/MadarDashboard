/* eslint-disable */
// @ts-nocheck

/**
 * A PATCH: an absent field is left as it is. For the contact fields, `null`
 * or a blank value clears them.
 */
export interface UpdateSupplierRequest {
  /** @nullable */
  address?: string | null;
  /** @nullable */
  bank_details?: string | null;
  /** @nullable */
  code?: string | null;
  /** @nullable */
  contact_name?: string | null;
  /** @nullable */
  email?: string | null;
  /** @nullable */
  is_active?: boolean | null;
  /** @nullable */
  lead_days?: number | null;
  /** @nullable */
  name?: string | null;
  /** @nullable */
  notes?: string | null;
  /** @nullable */
  payment_term_id?: string | null;
  /** @nullable */
  phone?: string | null;
  /** @nullable */
  tax_id?: string | null;
}
