/* eslint-disable */
// @ts-nocheck
import type { DueGroupView } from './dueGroupView';

/**
 * What falls due: always the four groups, in order.
 */
export interface DueSchedule {
  groups: DueGroupView[];
  today: string;
}
