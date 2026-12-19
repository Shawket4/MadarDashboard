/* eslint-disable */
// @ts-nocheck
import type { BranchKind } from './branchKind';
import type { PrinterBrand } from './printerBrand';
import type { ServePick } from './servePick';
import type { TillCloseReport } from './tillCloseReport';

export interface Branch {
  /** @nullable */
  address?: string | null;
  /**
     * Short org-unique branch prefix (A-Z0-9) embedded in every order_ref
     * (`<CODE>-YYMMDD-…`). Exposed so an offline device can mint the same ref the
     * server would, from first boot, without waiting for a synced order.
     * @nullable
     */
  code?: string | null;
  created_at: string;
  /**
     * Radius in meters within which this branch is considered a match. Defaults to 200.
     * @nullable
     */
  geo_radius_meters?: number | null;
  id: string;
  is_active: boolean;
  /**
     * `branch` sells; `warehouse` only holds stock (WAREHOUSE_DESIGN.md); `factory`
     * holds stock and makes goods. Neither sells.
     */
  kind: BranchKind;
  /**
     * WGS-84 latitude for geofenced branch resolution.
     * @nullable
     */
  latitude?: number | null;
  /**
     * WGS-84 longitude for geofenced branch resolution.
     * @nullable
     */
  longitude?: number | null;
  name: string;
  /**
     * A bill left open longer than this many hours is flagged as OLD (till
     * open notice, close warning, Z report). 1..168, default 3.
     * @minimum 1
     * @maximum 168
     */
  old_bill_hours: number;
  /**
     * The order flow (paid, preparing, ready, handed over) is on at this
     * branch: sales and fired rounds are tracked until handed over. Off by
     * default; while off the branch behaves exactly as before. Additive.
     */
  order_flow_enabled?: boolean;
  /**
     * Minutes an order may wait before it shows as late. `null` = the
     * default (10). Additive.
     * @minimum 1
     * @maximum 240
     * @nullable
     */
  order_flow_late_minutes?: number | null;
  /**
     * Print the order's tracking QR on the receipt. Its own switch, read
     * only while `order_flow_enabled` is on. Additive.
     */
  order_flow_receipt_qr?: boolean;
  org_id: string;
  /**
     * Convenience field — populated from the parent org's `logo_url`.
     * @nullable
     */
  org_logo_url?: string | null;
  /**
     * Convenience field — the parent org's receipt footer text (dashboard
     * org settings). `None` → the POS prints its default footer.
     * @nullable
     */
  org_receipt_footer?: string | null;
  /** @nullable */
  phone?: string | null;
  /**
     * Superseded by `serve_pick_effective`: true when a till here asks who is
     * serving at all (at Charge or at the handover). Kept for clients older
     * than `serve_pick`; a till that knows only this key asks at Charge.
     */
  pick_teller_at_checkout?: boolean;
  printer_brand?: PrinterBrand | null;
  /** @nullable */
  printer_ip?: string | null;
  /** @nullable */
  printer_port?: number | null;
  /**
     * Whether every dine-in sale here must belong to a table. Same shape as
     * the tax overrides: `null` inherits the organisation, which is not the
     * same as `false`. An explicit `false` lets a counter with two stools by
     * the window keep ringing walk-ups while the org's dining rooms seat
     * everyone; an explicit `true` does the reverse. This is the OVERRIDE —
     * the resolved answer is `branches::policy::require_table_for_orders`.
     * @nullable
     */
  require_table_for_orders?: boolean | null;
  serve_pick?: ServePick | null;
  /**
     * The rule that applies here: the branch's own, else the
     * organisation's. Additive.
     */
  serve_pick_effective?: ServePick;
  /** @nullable */
  service_charge_rate?: number | null;
  /** @nullable */
  service_charge_taxable?: boolean | null;
  /**
     * The drawer's standard opening float in minor units; drives the till
     * report's `standard_float` / `suggested_safe_drop`. `null` = none set.
     * @minimum 0
     * @nullable
     */
  standard_float?: number | null;
  /** @nullable */
  tax_inclusive?: boolean | null;
  /**
     * Tax policy OVERRIDES. `null` means inherit the organisation's setting —
     * which is not the same as `0`. An org that changes its rate still moves
     * every branch that never asked to differ; a branch that genuinely charges
     * no tax says so with an explicit `0`.
     * @nullable
     */
  tax_rate?: number | null;
  till_close_report?: TillCloseReport | null;
  /**
     * The rule that applies here: the branch's own, else the
     * organisation's. Additive.
     */
  till_close_report_effective?: TillCloseReport;
  /**
     * Effective IANA timezone name for this branch, resolved as
     * `branch.timezone → org.timezone → Africa/Cairo`. Always present;
     * clients should format all of this branch's timestamps in this zone.
     */
  timezone: string;
  /**
     * The branch's OWN zone: `null` when it follows the organisation's (then
     * `timezone` is the org's). `timezone` alone cannot say which, so an editor
     * that sent it back pinned the org's zone on an inheriting branch (sweep
     * FDASH-U7). Added in the 2026-12 release: older servers omit it.
     * @nullable
     */
  timezone_own?: string | null;
  updated_at: string;
}
