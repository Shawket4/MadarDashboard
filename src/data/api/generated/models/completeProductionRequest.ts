/* eslint-disable */
// @ts-nocheck
import type { ProductionInputEdit } from './productionInputEdit';

/**
 * `POST /production/orders/{id}/preview` and `/complete`.
 */
export interface CompleteProductionRequest {
  /** @nullable */
  client_ref?: string | null;
  good_qty: number;
  /** @nullable */
  inputs?: ProductionInputEdit[] | null;
  /** Also open a draft order for what is still missing. */
  plan_shortfall?: boolean;
  scrap_qty?: number;
}
