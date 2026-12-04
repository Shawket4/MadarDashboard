/* eslint-disable */
// @ts-nocheck
import type { FlowSpeedFigures } from './flowSpeedFigures';
import type { FlowSpeedGroup } from './flowSpeedGroup';
import type { FlowSpeedHour } from './flowSpeedHour';
import type { FlowSpeedKind } from './flowSpeedKind';

/**
 * The speed report (madar-flow `speed::report`). Cancelled units (a void, a
 * full refund) are left out of every figure.
 */
export interface FlowSpeedReport {
  by_branch: FlowSpeedGroup[];
  by_hour: FlowSpeedHour[];
  by_kind: FlowSpeedKind[];
  by_person: FlowSpeedGroup[];
  total: FlowSpeedFigures;
}
