/* eslint-disable */
// @ts-nocheck
import type { DocLineInput } from './docLineInput';

/**
 * `PATCH /purchasing/docs/{id}` (a draft). `lines`, when given, replaces them.
 */
export interface UpdateSupplierDoc {
  /** @nullable */
  applies_to_doc_id?: string | null;
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  doc_date?: string | null;
  /** @nullable */
  due_date?: string | null;
  /** @nullable */
  eta_uuid?: string | null;
  /** @nullable */
  lines?: DocLineInput[] | null;
  /** @nullable */
  note?: string | null;
  /** @nullable */
  payment_term_id?: string | null;
  /** @nullable */
  return_id?: string | null;
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_number?: string | null;
  /** @nullable */
  total?: number | null;
}
