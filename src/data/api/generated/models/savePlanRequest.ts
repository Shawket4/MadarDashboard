/* eslint-disable */
// @ts-nocheck
import type { BranchPlan } from './branchPlan';
import type { KitchenChitPrint } from './kitchenChitPrint';
import type { TillCloseReport } from './tillCloseReport';

export interface SavePlanRequest {
  branch_id: string;
  /**
     * The `version` the plan was loaded at. A save over a newer version is
     * refused (`PLAN_CHANGED`), so two people editing one branch never
     * silently overwrite each other.
     */
  expected_version: number;
  kitchen_chit_print?: KitchenChitPrint | null;
  plan: BranchPlan;
  till_close_report?: TillCloseReport | null;
}
