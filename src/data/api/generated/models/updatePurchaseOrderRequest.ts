/* eslint-disable */
// @ts-nocheck
import type { PoLineEdit } from './poLineEdit';

/**
 * `PATCH /purchasing/orders/{id}`: a field left out is unchanged, a nullable
 * one sent as `null` is cleared; `lines`, when given, replaces every line.
 * Editing a `to_approve` order returns it to `draft`.
 */
export interface UpdatePurchaseOrderRequest {
  /** @nullable */
  expected_at?: string | null;
  /** @nullable */
  lines?: PoLineEdit[] | null;
  /** @nullable */
  note?: string | null;
  /** @nullable */
  payment_term_id?: string | null;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_ref?: string | null;
}
