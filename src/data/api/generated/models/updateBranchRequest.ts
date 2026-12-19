/* eslint-disable */
// @ts-nocheck
import type { BranchKind } from './branchKind';
import type { PrinterBrand } from './printerBrand';
import type { ServePick } from './servePick';
import type { TillCloseReport } from './tillCloseReport';

/**
 * PATCH-style update. Fields fall into three categories:
 *
 * - **Absent** from JSON → keep existing value.
 * - **Present as `null`** (only the `printer_*` fields) → clear the column.
 * - **Present as a value** → set to that value.
 *
 * OpenAPI cannot express the absent-vs-null distinction cleanly, so all
 * fields are documented as optional and nullable. Clients targeting this
 * endpoint should send only the fields they want to change.
 */
export interface UpdateBranchRequest {
  /** @nullable */
  address?: string | null;
  /** @nullable */
  geo_radius_meters?: number | null;
  /** @nullable */
  is_active?: boolean | null;
  kind?: BranchKind | null;
  /** @nullable */
  latitude?: number | null;
  /** @nullable */
  longitude?: number | null;
  /** @nullable */
  name?: string | null;
  /**
     * Hours after which an open bill counts as old (1..168).
     * @minimum 1
     * @maximum 168
     * @nullable
     */
  old_bill_hours?: number | null;
  /**
     * The order flow's switch (see [`Branch`]). Absent (or `null`) leaves it
     * as it is. Turning it off closes what is still waiting.
     * @nullable
     */
  order_flow_enabled?: boolean | null;
  /**
     * Minutes before a waiting order shows as late, 1..240. Explicit `null`
     * returns the branch to the default; absent leaves it as it is.
     * @minimum 1
     * @maximum 240
     * @nullable
     */
  order_flow_late_minutes?: number | null;
  /**
     * The receipt's tracking QR. Absent (or `null`) leaves it as it is.
     * @nullable
     */
  order_flow_receipt_qr?: boolean | null;
  /** @nullable */
  phone?: string | null;
  /**
     * Superseded by `serve_pick`, kept for older dashboards. Read only when
     * `serve_pick` is absent, and only when it changes whether this branch
     * asks: `true` then asks at Charge here, `false` asks nobody here. The
     * same answer re-sent with every save changes nothing.
     * @nullable
     */
  pick_teller_at_checkout?: boolean | null;
  printer_brand?: PrinterBrand | null;
  /** @nullable */
  printer_ip?: string | null;
  /** @nullable */
  printer_port?: number | null;
  /** @nullable */
  require_table_for_orders?: boolean | null;
  serve_pick?: ServePick | null;
  /** @nullable */
  service_charge_rate?: number | null;
  /** @nullable */
  service_charge_taxable?: boolean | null;
  /**
     * Standard opening float in minor units (>= 0); explicit `null` clears it.
     * @minimum 0
     * @nullable
     */
  standard_float?: number | null;
  /** @nullable */
  tax_inclusive?: boolean | null;
  /** @nullable */
  tax_rate?: number | null;
  till_close_report?: TillCloseReport | null;
  /**
     * Absent (or `""`) = leave the zone as it is; an IANA name = the branch's
     * own zone; explicit `null` = follow the organisation's zone again (sweep
     * FDASH-U7: `null` used to be ignored like absent, so no client sent it).
     * @nullable
     */
  timezone?: string | null;
}
