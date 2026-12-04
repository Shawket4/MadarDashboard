/* eslint-disable */
// @ts-nocheck
import type { FlowSpeedFigures } from './flowSpeedFigures';

export interface FlowSpeedHour {
  figures: FlowSpeedFigures;
  /**
     * The hour the unit started in, on the branch's own clock (0-23).
     * @minimum 0
     */
  hour: number;
}
