/* eslint-disable */
// @ts-nocheck

export interface Supplier {
  /** @nullable */
  address?: string | null;
  /** @nullable */
  bank_details?: string | null;
  /**
     * The organisation's own code for the supplier; unique per org, ignoring case.
     * @nullable
     */
  code?: string | null;
  /** @nullable */
  contact_name?: string | null;
  created_at: string;
  /** @nullable */
  email?: string | null;
  id: string;
  is_active: boolean;
  /**
     * Days from order to delivery, 0 to 365; the default due date of an order.
     * @nullable
     */
  lead_days?: number | null;
  name: string;
  /** @nullable */
  notes?: string | null;
  org_id: string;
  /**
     * The supplier's default payment term (Suppliers and payables).
     * @nullable
     */
  payment_term_id?: string | null;
  /** @nullable */
  phone?: string | null;
  /** @nullable */
  tax_id?: string | null;
  updated_at: string;
}
