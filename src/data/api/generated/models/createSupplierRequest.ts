/* eslint-disable */
// @ts-nocheck

export interface CreateSupplierRequest {
  /** @nullable */
  address?: string | null;
  /** @nullable */
  bank_details?: string | null;
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /**
     * The organisation's own code; unique per org, ignoring case. Blank = none.
     * @nullable
     */
  code?: string | null;
  /** @nullable */
  contact_name?: string | null;
  /** @nullable */
  email?: string | null;
  /**
     * 0 to 365.
     * @nullable
     */
  lead_days?: number | null;
  name: string;
  /** @nullable */
  notes?: string | null;
  /** @nullable */
  payment_term_id?: string | null;
  /** @nullable */
  phone?: string | null;
  /** @nullable */
  tax_id?: string | null;
}
