/* eslint-disable */
// @ts-nocheck
import type { Level } from './level';

/**
 * The dial of an amount choice.
 */
export interface PreviewDial {
  max: number;
  min: number;
  start: number;
  step: number;
  stops?: Level[];
  /** @nullable */
  unit?: string | null;
}
