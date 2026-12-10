/* eslint-disable */
// @ts-nocheck

export type ListFloorTransfersParams = {
  branch_id: string;
  /** Sync cursor (as on /held-orders). Omit for the waiting queue only. */
  since?: string;
};
