/* eslint-disable */
// @ts-nocheck
import type { FlowUnitSteps } from './flowUnitSteps';

/**
 * The flow of one sale: its unit (a counter sale), the rounds of its bill (a
 * dine-in sale) or its online order. Empty when the sale never entered the
 * flow (the branch's switch was off).
 */
export interface FlowOrderSteps {
  order_id: string;
  units: FlowUnitSteps[];
}
