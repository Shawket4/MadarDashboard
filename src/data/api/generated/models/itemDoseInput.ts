/* eslint-disable */
// @ts-nocheck
import type { ItemDoseInputBySize } from './itemDoseInputBySize';
import type { ItemDoseInputMaxBySize } from './itemDoseInputMaxBySize';

export interface ItemDoseInput {
  /**
     * The starting amount for each size, by the size's label. A size left
     * out starts at the group's default. Replaces what was stored.
     */
  by_size: ItemDoseInputBySize;
  /**
     * The most each size may be dialled to, by the size's label, inside the
     * group's range. A size left out goes up to the group's `max`. Replaces
     * what was stored; LEFT OUT altogether (an editor that predates it),
     * the stored ceilings stay. A size's starting amount (its own, else the
     * group's default) must not be above it.
     * @nullable
     */
  max_by_size?: ItemDoseInputMaxBySize;
}
