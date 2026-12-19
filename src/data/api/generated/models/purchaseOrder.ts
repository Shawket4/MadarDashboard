/* eslint-disable */
// @ts-nocheck

export interface PurchaseOrder {
  /**
     * Quotes for the same need share this id.
     * @nullable
     */
  alternative_group_id?: string | null;
  /** @nullable */
  approved_at?: string | null;
  /** @nullable */
  approved_by?: string | null;
  /** @nullable */
  approved_by_name?: string | null;
  branch_id: string;
  /**
     * Branch label — populated by the order lists so the "All branches" view
     * can show which branch each PO belongs to; other endpoints leave it null.
     * @nullable
     */
  branch_name?: string | null;
  /** @nullable */
  cancel_note?: string | null;
  closed_short?: boolean;
  /** @nullable */
  closed_short_at?: string | null;
  /** @nullable */
  closed_short_by?: string | null;
  /** @nullable */
  closed_short_by_name?: string | null;
  /** @nullable */
  closed_short_reason?: string | null;
  created_at: string;
  created_by: string;
  /** @nullable */
  created_by_name?: string | null;
  /** @nullable */
  expected_at?: string | null;
  id: string;
  /** Past its expected date and still waiting for goods (ordered or partly received). */
  is_late?: boolean;
  /** @nullable */
  note?: string | null;
  org_id: string;
  /** @nullable */
  payment_term_id?: string | null;
  /** @nullable */
  received_at?: string | null;
  /** @nullable */
  received_by?: string | null;
  /** @nullable */
  reference?: string | null;
  /**
     * Why an approver sent the order back.
     * @nullable
     */
  reject_note?: string | null;
  /** @nullable */
  rejected_at?: string | null;
  /** @nullable */
  rejected_by?: string | null;
  /** @nullable */
  rejected_by_name?: string | null;
  /** @nullable */
  sent_at?: string | null;
  /** @nullable */
  sent_by?: string | null;
  /** @nullable */
  sent_by_name?: string | null;
  status: string;
  /** @nullable */
  submitted_at?: string | null;
  /** @nullable */
  submitted_by?: string | null;
  /** @nullable */
  submitted_by_name?: string | null;
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_name?: string | null;
  /**
     * The supplier's own reference for the order.
     * @nullable
     */
  supplier_ref?: string | null;
  /** Piastres: the sum of the lines' `line_cost`. */
  total?: number;
  updated_at: string;
}
