/* eslint-disable */
// @ts-nocheck
import type { GroupAmount } from './groupAmount';
import type { ItemDoseBySize } from './itemDoseBySize';

/**
 * One dose of an item.
 */
export interface ItemDose {
  /**
     * The starting amount for a size, by the size's label. A size not named
     * starts at the rule's default.
     */
  by_size: ItemDoseBySize;
  /**
     * The drink's own recipe already holds an ingredient of the kind the
     * dose deducts (its coffee): selling a dose would deduct it twice. Take
     * it out of the recipe.
     */
  doubles_up: boolean;
  group_id: string;
  group_name: string;
  /**
     * The option the dose sells: one unit of it is what one unit of the dose
     * deducts. Absent when the group has no live option yet (nothing can be
     * sold or deducted until it has one with a recipe).
     * @nullable
     */
  option_id?: string | null;
  /** @nullable */
  option_name?: string | null;
  rule: GroupAmount;
}
