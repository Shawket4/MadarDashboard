/* eslint-disable */
// @ts-nocheck
import type { AllocationView } from './allocationView';
import type { DocInstallment } from './docInstallment';
import type { DocKind } from './docKind';
import type { DocStatus } from './docStatus';
import type { PayState } from './payState';
import type { PoRef } from './poRef';
import type { SupplierDocLine } from './supplierDocLine';

/**
 * A supplier document with its lines, installments and allocations (to it, or from it for a credit). Repeats `SupplierDoc`'s fields.
 */
export interface SupplierDocFull {
  allocated: number;
  allocations: AllocationView[];
  /** @nullable */
  applies_to_doc_id?: string | null;
  /** @nullable */
  applies_to_ref?: string | null;
  /** @nullable */
  approved_by?: string | null;
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  branch_name?: string | null;
  created_at: string;
  created_by: string;
  delivered_to: string[];
  doc_date: string;
  /** @nullable */
  due_date?: string | null;
  /** @nullable */
  eta_uuid?: string | null;
  /** @nullable */
  hold_note?: string | null;
  id: string;
  installments: DocInstallment[];
  kind: DocKind;
  lines: SupplierDocLine[];
  match_warning_count: number;
  /** @nullable */
  note?: string | null;
  number: number;
  on_hold: boolean;
  org_id: string;
  pay_state?: PayState | null;
  /** @nullable */
  payment_term_id?: string | null;
  /** @nullable */
  posted_at?: string | null;
  /** @nullable */
  posted_by?: string | null;
  purchase_orders: PoRef[];
  /** `BL-124`, `DN-9`, `OB-1`. */
  ref: string;
  /** For a debit note or negative opening: the credit not yet set against a bill (on account). */
  residual: number;
  /** @nullable */
  return_id?: string | null;
  /** @nullable */
  reversed_by_id?: string | null;
  /** @nullable */
  reverses_id?: string | null;
  /** @nullable */
  reverses_ref?: string | null;
  status: DocStatus;
  subtotal: number;
  supplier_id: string;
  supplier_name: string;
  /**
     * The supplier's own number for it.
     * @nullable
     */
  supplier_number?: string | null;
  /** An opening may be negative. */
  total: number;
  vat: number;
}
