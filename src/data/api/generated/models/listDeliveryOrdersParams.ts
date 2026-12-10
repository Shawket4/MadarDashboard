/* eslint-disable */
// @ts-nocheck

export type ListDeliveryOrdersParams = {
  branch_id: string;
  /**
   * Comma-separated statuses to include (default: all).
   * @nullable
   */
  status?: string | null;
  /** @nullable */
  limit?: number | null;
};
