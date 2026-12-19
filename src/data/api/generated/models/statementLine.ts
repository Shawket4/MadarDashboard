/* eslint-disable */
// @ts-nocheck
import type { LedgerKind } from './ledgerKind';
import type { PaymentMethod } from './paymentMethod';
import type { PoRef } from './poRef';

/**
 * One line of a supplier statement; `balance` is what we owe after it.
 */
export interface StatementLine {
  balance: number;
  credit: number;
  date: string;
  debit: number;
  delivered_to: string[];
  /** @nullable */
  doc_id?: string | null;
  kind: LedgerKind;
  method?: PaymentMethod | null;
  /** @nullable */
  note?: string | null;
  /** @nullable */
  payment_id?: string | null;
  purchase_orders: PoRef[];
  ref: string;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  return_ref?: string | null;
  /** @nullable */
  reverses_ref?: string | null;
  /** @nullable */
  supplier_number?: string | null;
}
