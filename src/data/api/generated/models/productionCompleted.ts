/* eslint-disable */
// @ts-nocheck
import type { ProductionOrder } from './productionOrder';
import type { ProductionWarning } from './productionWarning';

export interface ProductionCompleted {
  order: ProductionOrder;
  shortfall_order?: ProductionOrder | null;
  warnings: ProductionWarning[];
}
