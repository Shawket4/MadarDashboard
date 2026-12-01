/* eslint-disable */
// @ts-nocheck
import type { TapStand } from './tapStand';

/**
 * Tap to identify at one branch.
 */
export interface TapSettings {
  branch_id: string;
  enabled: boolean;
  /**
     * The branch's stands. Kept while the switch is off, so switching it back
     * on needs no tag rewritten.
     */
  stands: TapStand[];
}
