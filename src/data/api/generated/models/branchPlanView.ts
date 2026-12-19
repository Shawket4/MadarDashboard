/* eslint-disable */
// @ts-nocheck
import type { BranchPlan } from './branchPlan';
import type { KitchenChitPrint } from './kitchenChitPrint';
import type { PlanCategory } from './planCategory';
import type { PlanRegisteredDevice } from './planRegisteredDevice';
import type { SectionCount } from './sectionCount';
import type { TillCloseReport } from './tillCloseReport';

export interface BranchPlanView {
  branch_id: string;
  categories: PlanCategory[];
  devices: PlanRegisteredDevice[];
  /** Items routed to a section one by one, bypassing their category. */
  item_overrides: SectionCount[];
  kitchen_chit_print?: KitchenChitPrint | null;
  /** What this branch's tills use: the override, else the business rule. */
  kitchen_chit_print_effective: KitchenChitPrint;
  /**
     * Kitchen items not yet bumped, per section. A section with any can't be
     * removed (spec KS-9, CH-4).
     */
  open_items: SectionCount[];
  /** The business rule, to label "Follow the business: ...". */
  org_kitchen_chit_print: KitchenChitPrint;
  /** The business rule, to label "Follow the business: ...". */
  org_till_close_report: TillCloseReport;
  plan: BranchPlan;
  /** The branch's kitchen routing mode as stored now. */
  routing_mode: string;
  /**
     * False until the plan is first saved. Until then it is assembled from the
     * branch's existing stations, printers and registered devices.
     */
  saved: boolean;
  till_close_report?: TillCloseReport | null;
  /** What this branch's tills use: the override, else the business rule. */
  till_close_report_effective: TillCloseReport;
  /** Bumped by every save; send it back as `expected_version`. */
  version: number;
}
