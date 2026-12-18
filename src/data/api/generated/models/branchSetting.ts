/* eslint-disable */
// @ts-nocheck
import type { Level } from './level';

/**
 * A branch's own levels on an amount choice.
 */
export interface BranchSetting {
  branch_id: string;
  stops: Level[];
}
