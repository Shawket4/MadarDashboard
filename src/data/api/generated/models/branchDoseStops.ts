/* eslint-disable */
// @ts-nocheck
import type { DoseStop } from './doseStop';
import type { GroupAmount } from './groupAmount';

/**
 * One dose group as a branch's dials show it.
 */
export interface BranchDoseStops {
  /**
     * Drinks with a list of their own for this group: theirs wins at every
     * branch, this one too.
     */
  drinks_with_own: number;
  group_id: string;
  group_name: string;
  /** The group's rule, with the organisation's stops. */
  rule: GroupAmount;
  /**
     * What this branch's dials show for a drink with no list of its own:
     * the branch's list, else the organisation's.
     */
  stops: DoseStop[];
  /** Where `stops` come from: `branch`, `organisation` or `none`. */
  stops_source: string;
}
