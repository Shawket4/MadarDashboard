/* eslint-disable */
// @ts-nocheck

/**
 * Where a production order stands. Cancelled and voided are final, as is done.
 */
export type ProductionOrderStatus = typeof ProductionOrderStatus[keyof typeof ProductionOrderStatus];


export const ProductionOrderStatus = {
  draft: 'draft',
  in_progress: 'in_progress',
  done: 'done',
  cancelled: 'cancelled',
  voided: 'voided',
} as const;
