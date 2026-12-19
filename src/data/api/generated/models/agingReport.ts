/* eslint-disable */
// @ts-nocheck
import type { AgingRow } from './agingRow';
import type { AgingTotals } from './agingTotals';

/**
 * Payables aging as of a date.
 */
export interface AgingReport {
  as_of: string;
  rows: AgingRow[];
  totals: AgingTotals;
}
