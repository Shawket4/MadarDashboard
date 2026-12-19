/* eslint-disable */
// @ts-nocheck
import type { BranchKind } from './branchKind';

/**
 * A location's own markup (basis points); `None` = the org's.
 */
export interface LocationMarkup {
  branch_id: string;
  branch_name: string;
  kind: BranchKind;
  /** @nullable */
  markup_bp?: number | null;
}
