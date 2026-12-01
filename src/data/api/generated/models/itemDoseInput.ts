/* eslint-disable */
// @ts-nocheck
import type { ItemDoseInputBySize } from './itemDoseInputBySize';

export interface ItemDoseInput {
  /**
     * The starting amount for each size, by the size's label. A size left
     * out starts at the group's default. Replaces what was stored.
     */
  by_size: ItemDoseInputBySize;
}
