/* eslint-disable */
// @ts-nocheck

export type ListOrdersParams = {
  branch_id?: string;
  till_id?: string;
  updated_after?: string;
  page?: number;
  per_page?: number;
  teller_name?: string;
  /**
   * Filter by the WAITER who opened the ticket (ILIKE, partial match). Matches
   * only orders that carry a waiter (dine-in settled from a waiter's ticket).
   */
  waiter_name?: string;
  payment_method?: string;
  status?: string;
  from?: string;
  to?: string;
  /** Filter by order origin: "dine_in" or "delivery". */
  order_type?: string;
  /** Filter delivery orders by channel: "in_mall" or "outside". */
  channel?: string;
  /**
   * When true, each order in `data` embeds its full line items
   * (addons/optionals) — the response shape becomes
   * [PaginatedOrdersFull]. Lets offline-first clients cache complete
   * orders in one round trip instead of fetching each order separately.
   */
  include_items?: boolean;
  /**
   * Comma-separated menu_item UUIDs left out of the summary's
   * `line_items` count (units sold) — e.g. water bottles or service
   * pseudo-items that inflate it. Affects ONLY that KPI: revenue, order
   * counts, and the order rows themselves are untouched.
   */
  exclude_items?: string;
};
