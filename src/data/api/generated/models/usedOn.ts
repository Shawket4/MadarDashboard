/* eslint-disable */
// @ts-nocheck
import type { Level } from './level';
import type { PickRule } from './pickRule';
import type { SizeSetting } from './sizeSetting';

/**
 * One drink the choice is on, and what differs there.
 */
export interface UsedOn {
  /** @nullable */
  category_id?: string | null;
  item_id: string;
  /**
     * Read only, for the editor's table: the drink's name, its Arabic name,
     * its category and its size labels.
     * @nullable
     */
  item_name?: string | null;
  /** @nullable */
  item_name_ar?: string | null;
  offered_option_ids?: string[];
  /**
     * Every live option, future ones included. False: only
     * [`Self::offered_option_ids`].
     */
  offers_all?: boolean;
  pick?: PickRule | null;
  size_labels?: string[];
  /** Amount choices: a size's own start and ceiling. */
  sizes?: SizeSetting[];
  /** Where the choice sits among the drink's choices. */
  sort?: number;
  /**
     * Amount choices: the drink's own levels; absent = the branch's, else
     * the choice's. `Some([])` names none.
     * @nullable
     */
  stops?: Level[] | null;
}
