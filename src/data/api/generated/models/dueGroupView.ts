/* eslint-disable */
// @ts-nocheck
import type { DueGroup } from './dueGroup';
import type { DueLine } from './dueLine';

/**
 * One group of the due schedule.
 */
export interface DueGroupView {
  cash_needed: number;
  /** @nullable */
  from?: string | null;
  group: DueGroup;
  lines: DueLine[];
  /** @nullable */
  to?: string | null;
}
