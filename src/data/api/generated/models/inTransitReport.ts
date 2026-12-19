/* eslint-disable */
// @ts-nocheck
import type { InTransitRow } from './inTransitRow';

/**
 * `GET /inventory/orgs/{org_id}/in-transit`.
 */
export interface InTransitReport {
  lines: number;
  missing_cost_lines: number;
  overdue_hours: number;
  rows: InTransitRow[];
  /** Piastres, over the rows that have a cost. */
  total_value: number;
  transfers: number;
}
