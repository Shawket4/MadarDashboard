/* eslint-disable */
// @ts-nocheck

/**
 * A size's own start and ceiling on a drink (amount choices).
 */
export interface SizeSetting {
  label: string;
  /** @nullable */
  max?: number | null;
  /** @nullable */
  start?: number | null;
}
