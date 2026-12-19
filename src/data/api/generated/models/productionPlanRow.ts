/* eslint-disable */
// @ts-nocheck
import type { PlanShort } from './planShort';

/**
 * One row of `GET /production/branches/{branch_id}/plan`.
 */
export interface ProductionPlanRow {
  batch_qty: number;
  batches: number;
  bom_id: string;
  bom_version: number;
  name: string;
  need: number;
  on_hand: number;
  open_requests: number;
  output_item_id: string;
  /** @nullable */
  par_max?: number | null;
  par_min: number;
  planned: number;
  shortages: PlanShort[];
  suggested: number;
  unit: string;
}
