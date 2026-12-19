/* eslint-disable */
// @ts-nocheck
import type { PurchaseOrder } from './purchaseOrder';
import type { PurchaseOrderLine } from './purchaseOrderLine';

export type PurchaseOrderFull = PurchaseOrder & ({
  /**
     * The organisation's approval line in piastres (a total above it needs an
     * approver); `null` when none is set or Suppliers and payables is off.
     * @nullable
     */
  approval_line?: number | null;
  lines: PurchaseOrderLine[];
});
