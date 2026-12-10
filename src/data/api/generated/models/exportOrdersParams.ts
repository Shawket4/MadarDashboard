/* eslint-disable */
// @ts-nocheck

export type ExportOrdersParams = {
  branch_id?: string;
  till_id?: string;
  teller_name?: string;
  /** Filter by the WAITER who opened the ticket (ILIKE, partial match). */
  waiter_name?: string;
  payment_method?: string;
  status?: string;
  from?: string;
  to?: string;
  /**
   * Filter by order origin: "dine_in" or "delivery" (as the orders list).
   * The dashboards always sent the list's filter here; until 2026-12-04 it
   * was ignored and a list filtered to delivery exported every order.
   */
  order_type?: string;
  /** Filter delivery orders by channel: "in_mall" or "outside" (as the list). */
  channel?: string;
  /**
   * Read the export a page at a time: at most this many orders (1 to
   * [`EXPORT_ORDERS_MAX_PAGE`]; more is clamped), newest first. Absent, the
   * answer is every matching order in one body, as it always was. `total`
   * and `summary` describe the whole export on every page;
   * `ingredient_costs` covers the orders of the page it comes with.
   * @minimum 1
   * @maximum 2000
   */
  limit?: number;
  /**
   * Orders to skip before the page (with `limit`; default 0).
   * @minimum 0
   */
  offset?: number;
};
