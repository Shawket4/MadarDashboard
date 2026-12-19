/* eslint-disable */
// @ts-nocheck

/**
 * A supplier's delivery performance.
 */
export interface SupplierPerformanceRow {
  /** @nullable */
  avg_lead_days?: number | null;
  /** @nullable */
  fill_bp?: number | null;
  /** @nullable */
  on_time_bp?: number | null;
  orders: number;
  qty_on_time: number;
  qty_ordered: number;
  qty_received: number;
  supplier_id: string;
  supplier_name: string;
}
