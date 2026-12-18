/* eslint-disable */
// @ts-nocheck

/**
 * How many options the customer may pick. Required = `min >= 1`; single =
 * `max == 1`; `max` absent = no cap.
 */
export interface PickRule {
  /** @nullable */
  max?: number | null;
  min: number;
}
