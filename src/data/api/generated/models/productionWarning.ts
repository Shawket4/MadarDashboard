/* eslint-disable */
// @ts-nocheck
import type { ProductionWarningCode } from './productionWarningCode';

export interface ProductionWarning {
  code: ProductionWarningCode;
  /** @nullable */
  name?: string | null;
  /** @nullable */
  org_ingredient_id?: string | null;
  /** @nullable */
  qty?: number | null;
}
