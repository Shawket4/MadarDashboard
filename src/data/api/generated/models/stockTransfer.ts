/* eslint-disable */
// @ts-nocheck
import type { BranchKind } from './branchKind';
import type { StockTransferLine } from './stockTransferLine';
import type { TransferStamp } from './transferStamp';
import type { TransferStatus } from './transferStatus';

export interface StockTransfer {
  cancelled?: TransferStamp | null;
  created: TransferStamp;
  destination_branch_id: string;
  destination_branch_name: string;
  destination_kind: BranchKind;
  dispatched?: TransferStamp | null;
  id: string;
  lines: StockTransferLine[];
  /** @nullable */
  note?: string | null;
  org_id: string;
  received?: TransferStamp | null;
  /** `TR-1043`, per org. */
  reference: string;
  requested?: TransferStamp | null;
  source_branch_id: string;
  source_branch_name: string;
  source_kind: BranchKind;
  status: TransferStatus;
}
