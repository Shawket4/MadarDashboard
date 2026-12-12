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
     * The previous period of equal length (`from − (to − from)` to `from`),
     * when both `from` and `to` were given.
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
