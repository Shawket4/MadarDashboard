/* eslint-disable */
// @ts-nocheck
import type { FlowHistoryEntry } from './flowHistoryEntry';
import type { FlowUnit } from './flowUnit';

export interface FlowUnitSteps {
  /** Empty for an online order: its steps are the unit's own times. */
  history: FlowHistoryEntry[];
  unit: FlowUnit;
}
