/* eslint-disable */
// @ts-nocheck

/**
 * One line of a dispatch.
 */
export interface DispatchTransferLine {
  line_id: string;
  /**
     * Why less than planned (required when `qty` is below the plan).
     * @nullable
     */
  note?: string | null;
  /** What actually leaves; at most the planned quantity. */
  qty: number;
}
