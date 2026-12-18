/* eslint-disable */
// @ts-nocheck
import type { GroupAmount } from './groupAmount';

/**
 * A built-in starting point for a dose group.
 */
export interface DosePreset {
  /** `sugar`: the standard Egyptian sugar levels. The dashboards name it. */
  key: string;
  /** The whole rule it sets, with its stops. */
  rule: GroupAmount;
}
