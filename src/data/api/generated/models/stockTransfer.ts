/* eslint-disable */
// @ts-nocheck
import type { BranchKind } from './branchKind';
import type { Side } from './side';
import type { StockTransferLine } from './stockTransferLine';
import type { TransferDifference } from './transferDifference';
import type { TransferPricing } from './transferPricing';
import type { TransferReceipt } from './transferReceipt';
import type { TransferStamp } from './transferStamp';
import type { TransferStatus } from './transferStatus';

export interface StockTransfer {
  accepted?: TransferStamp | null;
  /** Accepting it needs `inventory.transfers.approve` (value over the limit). */
  approval_needed?: boolean;
  /**
     * The transfer this one re-sends a shortfall of.
     * @nullable
     */
  backorder_of?: string | null;
  /** @nullable */
  backorder_of_reference?: string | null;
  cancelled?: TransferStamp | null;
  /** @nullable */
  close_note?: string | null;
  closed?: TransferStamp | null;
  created: TransferStamp;
  destination_branch_id: string;
  destination_branch_name: string;
  destination_kind: BranchKind;
  /** The differences it closed with. */
  differences?: TransferDifference[];
  dispatched?: TransferStamp | null;
  /**
     * When the stock is expected to arrive.
     * @nullable
     */
  expected_at?: string | null;
  id: string;
  /**
     * Which SIDE started it (not a user): `destination` = a request,
     * `source` = a draft or a proposal.
     */
  initiated_by?: Side;
  lines: StockTransferLine[];
  /**
     * The markup (basis points) frozen at dispatch for `cost_plus`.
     * @nullable
     */
  markup_bp?: number | null;
  /** @nullable */
  note?: string | null;
  org_id: string;
  pricing?: TransferPricing | null;
  /** Every receipt so far, oldest first. */
  receipts?: TransferReceipt[];
  received?: TransferStamp | null;
  /** `TR-1043`, per org. */
  reference: string;
  requested?: TransferStamp | null;
  source_branch_id: string;
  source_branch_name: string;
  source_kind: BranchKind;
  status: TransferStatus;
  /**
     * Piastres: Σ qty_sent × (frozen unit cost, else the source's current
     * cost); `None` when no line has a cost.
     * @nullable
     */
  value?: number | null;
}
