/* eslint-disable */
// @ts-nocheck

/**
 * The tap a browser made before the stand knew it, rung now that it is
 * `member`: what the page is to say, and for which stand.
 */
export interface WaitingTap {
  /** The stand's code: the page shows `/tapped/{code}?r={outcome}`. */
  code: string;
  /**
     * `sent` | `waiting` | `cooldown` | `busy` | `offline`, as the tap's own
     * redirect says them.
     */
  outcome: string;
}
