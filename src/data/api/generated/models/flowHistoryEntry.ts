/* eslint-disable */
// @ts-nocheck

/**
 * One event in a unit's history, in the order the fold applied them.
 */
export interface FlowHistoryEntry {
  /**
     * `ready`, `unready`, `hand_over`, `close_all`, `reopen`, `till_close`,
     * `cancel`.
     */
  action: string;
  /**
     * Whether it changed the unit. An event that did not (a second tap, a
     * close that found nothing open) stays in the history, unapplied.
     */
  applied: boolean;
  at: string;
  /** @nullable */
  by?: string | null;
  /** @nullable */
  by_name?: string | null;
  id: string;
  /** `till`, `kitchen`, `dashboard`, `system`. */
  source: string;
  /** The unit's step after this event. */
  step: string;
}
