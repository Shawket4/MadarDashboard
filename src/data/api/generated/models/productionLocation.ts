/* eslint-disable */
// @ts-nocheck
import type { BranchKind } from './branchKind';

/**
 * A factory (`branches.kind = 'factory'`) and its open orders.
 */
export interface ProductionLocation {
  branch_id: string;
  /** Always `factory` today; kept so a client can group locations by kind. */
  kind: BranchKind;
  name: string;
  /** Draft + in-progress orders. */
  open_orders: number;
}
