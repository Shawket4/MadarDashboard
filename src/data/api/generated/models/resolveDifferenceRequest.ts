/* eslint-disable */
// @ts-nocheck
import type { ChargedTo } from './chargedTo';
import type { DifferenceResolution } from './differenceResolution';

/**
 * `POST /inventory/transfer-lines/{line_id}/resolve`.
 */
export interface ResolveDifferenceRequest {
  charged_to?: ChargedTo | null;
  /** @nullable */
  note?: string | null;
  resolution: DifferenceResolution;
}
