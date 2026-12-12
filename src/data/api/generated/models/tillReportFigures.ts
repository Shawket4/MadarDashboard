/* eslint-disable */
// @ts-nocheck
import type { CashMovementSummaryRow } from './cashMovementSummaryRow';
import type { PaymentSummaryRow } from './paymentSummaryRow';
import type { TillDrawerOpen } from './tillDrawerOpen';
import type { TillPersonLine } from './tillPersonLine';
import type { TillSpotView } from './tillSpotView';

/**
 * The report figures shared by the new `TillReportResponse` and the legacy
 * `ShiftReportResponse` (flattened into both).
 */
export interface TillReportFigures {
  /**
     * The till's sold sales by who served them: the person picked at
     * checkout (`orders.sold_by`), else whoever was signed in. Largest first;
     * the lines add up to `total_payments` and `total_tips` (the drawer is
     * shared and is not split). OMITTED unless someone on this till was
     * picked, so a till that never asked reports exactly as before.
     * `madar_till::report::by_person`. Additive.
     */
  by_person?: TillPersonLine[];
  cash_adjustments: number;
  cash_in_refunded_sales?: number;
  cash_movements: CashMovementSummaryRow[];
  cash_movements_in: number;
  cash_movements_net: number;
  cash_movements_out: number;
  cash_tips: number;
  /**
     * Every press of the till's own "Open drawer" button (no sale behind it):
     * who, when, which device. Oldest first. Additive (sweep 2026-12-11).
     */
  drawer_opens?: TillDrawerOpen[];
  expected_cash: number;
  net_payments: number;
  non_cash_tips: number;
  payment_summary: PaymentSummaryRow[];
  printed_at: string;
  refunds_issued_amount?: number;
  refunds_issued_cash?: number;
  refunds_issued_count?: number;
  refunds_issued_service_charge?: number;
  /**
     * The tax and service charge inside the refunds issued FROM this till's
     * drawer (`refunds_issued_amount`'s split).
     */
  refunds_issued_tax?: number;
  safe_drops: number;
  service_charge_waived_amount?: number;
  /**
     * Table bills whose service charge was removed (`orders:waive_service`),
     * and what those charges came to. Not part of any total.
     */
  service_charge_waived_count?: number;
  /** Who viewed (and printed) the cash spot report of this till, oldest first. Additive. */
  spot_views?: TillSpotView[];
  /**
     * Staff drinks put on the branch's pool during this till, and how many of
     * them were past the day's allowance. The Z report shows what the shop
     * gave its own people; the money is zero, so neither figure enters any
     * total. Additive — an older tablet simply does not read them.
     */
  staff_drinks_count?: number;
  staff_drinks_overspent_count?: number;
  /**
     * `branches.standard_float`.
     * @nullable
     */
  standard_float?: number | null;
  /** @nullable */
  suggested_safe_drop?: number | null;
  /** @nullable */
  timezone?: string | null;
  total_payments: number;
  /** Service charge on this till's sales, less what their refunds took back. */
  total_service_charge?: number;
  /**
     * Tax on this till's sales, less the tax their refunds took back (a
     * partial refund takes back its pro-rata share; a voided or fully
     * refunded sale is out altogether). Additive.
     */
  total_tax?: number;
  total_tips: number;
  voided_amount: number;
}
