/* eslint-disable */
// @ts-nocheck

export interface TaxReport {
  discount_amount: number;
  /** @nullable */
  from?: string | null;
  /** `total_amount`, net of refunds, across every branch. */
  net_revenue: number;
  /** `tax_collected - refunded_tax` — what is actually owed for the period. */
  net_tax_due: number;
  order_count: number;
  /**
     * The org's current tax rate, as a decimal fraction. Informational only —
     * individual orders carry the rate that was actually applied at sale
     * time (`tax_rate_applied`), which may differ if the rate changed since.
     */
  org_tax_rate: number;
  refunded_tax: number;
  /** Net of refunded service charge. */
  service_charge_amount: number;
  /** Sum of `orders.subtotal` across every branch, before discount or tax. */
  subtotal: number;
  /**
     * Tax on every non-voided sale in the range, before refunds (a sale later
     * refunded in full included).
     */
  tax_collected: number;
  /**
     * The base `tax_collected` was charged on, WITHOUT the VAT, in both tax
     * modes: an inclusive sale's figure excludes the tax inside its price.
     * `total_amount - tax_amount - delivery_fee`, less a service charge that
     * was not taxed, over the same sales as `tax_collected` (every non-voided
     * sale, before refunds), so `tax_collected / taxable_sales_net` reads the
     * rate. `subtotal - discount_amount` still contains an inclusive sale's
     * tax (sweep WEB-U17). Added in the 2026-12 release: older servers omit it.
     */
  taxable_sales_net: number;
  /** @nullable */
  to?: string | null;
  voided_orders: number;
}
