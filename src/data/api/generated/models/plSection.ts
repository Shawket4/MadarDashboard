/* eslint-disable */
// @ts-nocheck
import type { PlRow } from './plRow';
import type { PlSectionKey } from './plSectionKey';

/**
 * One section of the profit and loss.
 */
export interface PlSection {
  /**
     * The comparison period's total.
     * @nullable
     */
  compare_total?: number | null;
  /** Which section. */
  key: PlSectionKey;
  /** Its rows. */
  rows: PlRow[];
  /** The section's total. */
  total: number;
}
