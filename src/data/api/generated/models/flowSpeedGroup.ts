/* eslint-disable */
// @ts-nocheck
import type { FlowSpeedFigures } from './flowSpeedFigures';

export interface FlowSpeedGroup {
  figures: FlowSpeedFigures;
  /**
     * The branch's or the person's id. Absent in "by person": nobody is named
     * on the hand over (an online order).
     * @nullable
     */
  key?: string | null;
  /**
     * The branch's or the person's name.
     * @nullable
     */
  name?: string | null;
}
