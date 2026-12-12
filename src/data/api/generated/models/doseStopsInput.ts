/* eslint-disable */
// @ts-nocheck
import type { DoseStop } from './doseStop';

/**
 * A whole list of named stops, replacing what the level held.
 */
export interface DoseStopsInput {
  /**
     * Least first or in any order (they are stored least first). `[]` is a
     * list too: this level names no stops, whatever the next one says.
     */
  stops: DoseStop[];
}
