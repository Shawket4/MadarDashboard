/* eslint-disable */
// @ts-nocheck
import type { StatementLine } from './statementLine';

/**
 * A supplier's statement for a period.
 */
export interface SupplierStatement {
  /** @nullable */
  branch_id?: string | null;
  closing_balance: number;
  from: string;
  lines: StatementLine[];
  opening_balance: number;
  supplier_id: string;
  supplier_name: string;
  /** @nullable */
  supplier_tax_id?: string | null;
  to: string;
  total_credit: number;
  total_debit: number;
}
