/* eslint-disable */
// @ts-nocheck
import type { FlowUnit } from './flowUnit';

/**
 * The units the tap moved, as they stand now. Empty when it changed nothing
 * (already done, not applicable, or its unit has not arrived yet): that is
 * not an error.
 */
export interface FlowTapResponse {
  units: FlowUnit[];
}
