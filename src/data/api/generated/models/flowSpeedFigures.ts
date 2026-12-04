/* eslint-disable */
// @ts-nocheck

/**
 * The figures of one group (madar-flow `speed::Figures`). Times run from the
 * unit's start (payment, fire time or acceptance) to the hand over.
 */
export interface FlowSpeedFigures {
  /**
     * Start to ready, where something set ready.
     * @nullable
     */
  avg_ready_seconds?: number | null;
  /** @nullable */
  avg_seconds?: number | null;
  /**
     * Nobody tapped them; the last till's close closed them. Not timed.
     * @minimum 0
     */
  closed_at_till_close: number;
  /**
     * Units handed over: the only ones that are timed.
     * @minimum 0
     */
  handed_over: number;
  /**
     * Handed over after the branch's late threshold.
     * @minimum 0
     */
  late: number;
  /** @nullable */
  median_seconds?: number | null;
  /**
     * Still waiting.
     * @minimum 0
     */
  open: number;
  /** @nullable */
  p90_seconds?: number | null;
}
