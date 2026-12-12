/* eslint-disable */
// @ts-nocheck
import type { DoseStop } from './doseStop';
import type { GroupAmount } from './groupAmount';
import type { ItemDoseBySize } from './itemDoseBySize';
import type { ItemDoseMaxBySize } from './itemDoseMaxBySize';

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
     * The most a size may be dialled to, by the size's label, where it has
     * a ceiling of its own under the rule's `max`. A size not named goes up
     * to the rule's `max`.
     */
  max_by_size: ItemDoseMaxBySize;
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
  /**
     * The named stops this drink's dial shows wherever a branch has no list
     * of its own: the drink's own list, else the organisation's (`rule.stops`).
     * Always answered by this server; optional in the schema so a client
     * still reads a server that predates named stops.
     */
  stops?: DoseStop[];
  /**
     * Where `stops` come from: `drink` (its own list, which also wins over
     * any branch's), `organisation`, or `none`. Always answered by this
     * server; optional in the schema, like `stops`.
     */
  stops_source?: string;
}
