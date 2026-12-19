/* eslint-disable */
// @ts-nocheck
import type { DocStatus } from './docStatus';
import type { MatchWarning } from './matchWarning';

/**
 * A bill that carries match warnings.
 */
export interface WarnedBill {
  doc_date: string;
  doc_id: string;
  ref: string;
  status: DocStatus;
  supplier_name: string;
  warnings: MatchWarning[];
}
