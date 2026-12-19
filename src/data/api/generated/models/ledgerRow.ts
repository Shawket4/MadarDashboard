/* eslint-disable */
// @ts-nocheck
import type { LedgerCategory } from './ledgerCategory';
import type { LedgerKind } from './ledgerKind';
import type { PaymentMethod } from './paymentMethod';

/**
 * One row of the accountant's ledger CSV.
 */
export interface LedgerRow {
  /** @nullable */
  branch_name?: string | null;
  category: LedgerCategory;
  credit: number;
  date: string;
  debit: number;
  kind: LedgerKind;
  method?: PaymentMethod | null;
  /** @nullable */
  note?: string | null;
  ref: string;
  /** @nullable */
  reference?: string | null;
  subtotal: number;
  supplier_id: string;
  supplier_name: string;
  /** @nullable */
  supplier_number?: string | null;
  /** @nullable */
  supplier_tax_id?: string | null;
  vat: number;
}
