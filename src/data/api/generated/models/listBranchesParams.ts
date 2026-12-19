/* eslint-disable */
// @ts-nocheck
import type { BranchKind } from './branchKind';

export type ListBranchesParams = {
  /** Organization whose branches to list. Must match the caller's JWT org. */
  org_id: string;
  /**
   * Only this kind. Omitted: selling branches, plus warehouses when
   * `include_warehouses` is set and factories when `include_factories` is.
   */
  kind?: BranchKind;
  /**
   * Also list warehouses (when `kind` is omitted). Off by default so a
   * client that predates warehouses (POS and KDS device setup, the staff
   * app) never offers one as a branch to sell from.
   */
  include_warehouses?: boolean;
  /**
   * Also list factories (when `kind` is omitted). New dashboards (Release D)
   * send true; older clients never see a factory, because they treat any
   * kind that is not `warehouse` as a shop.
   */
  include_factories?: boolean;
};
