/* eslint-disable */
// @ts-nocheck
import type { DocKind } from './docKind';
import type { DocLineInput } from './docLineInput';

/**
 * `POST /purchasing/orgs/{org_id}/docs`.
 */
export interface CreateSupplierDoc {
  /**
     * Debit note: the bill it is set against.
     * @nullable
     */
  applies_to_doc_id?: string | null;
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  client_ref?: string | null;
  /** @nullable */
  doc_date?: string | null;
  /** @nullable */
  due_date?: string | null;
  /** @nullable */
  eta_uuid?: string | null;
  kind: DocKind;
  /** May be empty for an opening balance or a debit note that prefills from `return_id`. */
  lines?: DocLineInput[];
  /** @nullable */
  note?: string | null;
  /** @nullable */
  payment_term_id?: string | null;
  /**
     * Debit note: prefills the lines when `lines` is empty.
     * @nullable
     */
  return_id?: string | null;
  supplier_id: string;
  /** @nullable */
  supplier_number?: string | null;
  /**
     * Opening balance only, signed.
     * @nullable
     */
  total?: number | null;
}
