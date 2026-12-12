/* eslint-disable */
// @ts-nocheck
import type { PayoutBranchTotal } from './payoutBranchTotal';
import type { PayoutItemTotal } from './payoutItemTotal';
import type { PayoutsCashFlow } from './payoutsCashFlow';
import type { PayoutTellerTotal } from './payoutTellerTotal';
import type { PayoutTrendPoint } from './payoutTrendPoint';
import type { PayoutTypeTotal } from './payoutTypeTotal';

export interface PayoutsReport {
  by_branch: PayoutBranchTotal[];
  by_teller: PayoutTellerTotal[];
  cash_flow: PayoutsCashFlow;
  /** `day` | `week` | `month`. */
  granularity: string;
  /**
     * How many rows `payouts/rows` holds for this scope and range (every
     * pay-out, corrected ones included): the export's exact size. Additive.
     */
  payout_rows?: number;
  /**
     * The period the change is measured against: the same span of the shop's
     * calendar just before `from` (a calendar month for a calendar month,
     * else as many days), and while the period is still running only as much
     * of it as has elapsed (today so far against yesterday up to the same
     * time). `previous_to` is the last instant included.
     * @nullable
     */
  previous_from?: string | null;
  /** @nullable */
  previous_to?: string | null;
  /** Per type over the previous period; empty without one. */
  previous_totals: PayoutTypeTotal[];
  /** Stock purchases by item, largest first. */
  stock_items: PayoutItemTotal[];
  /** Per type, largest first. */
  totals: PayoutTypeTotal[];
  /** Per period and type, oldest first. */
  trend: PayoutTrendPoint[];
}
