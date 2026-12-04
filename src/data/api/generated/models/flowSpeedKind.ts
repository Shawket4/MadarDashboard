/* eslint-disable */
// @ts-nocheck
import type { FlowSpeedFigures } from './flowSpeedFigures';

export interface FlowSpeedKind {
  figures: FlowSpeedFigures;
  /** `counter`, `round` or `online`. */
  kind: string;
}
