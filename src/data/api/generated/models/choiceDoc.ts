/* eslint-disable */
// @ts-nocheck
import type { AmountRule } from './amountRule';
import type { BranchSetting } from './branchSetting';
import type { ChoiceFacts } from './choiceFacts';
import type { ChoiceKind } from './choiceKind';
import type { ChoiceOption } from './choiceOption';
import type { OptionPrice } from './optionPrice';
import type { PickRule } from './pickRule';
import type { StockRule } from './stockRule';
import type { TemplateKey } from './templateKey';
import type { UsedOn } from './usedOn';

/**
 * One choice and everything that belongs to it.
 */
export interface ChoiceDoc {
  amount?: AmountRule | null;
  /** Amount choices: branches with levels of their own. */
  branches?: BranchSetting[];
  facts?: ChoiceFacts | null;
  /**
     * Absent on a choice not saved yet.
     * @nullable
     */
  id?: string | null;
  is_active?: boolean;
  kind: ChoiceKind;
  name: string;
  /** @nullable */
  name_ar?: string | null;
  /** List choices only (an amount's unit option is in [`AmountRule`]). */
  options?: ChoiceOption[];
  /**
     * Private to one drink (D4). Set when the choice is made; never moved.
     * @nullable
     */
  owner_item_id?: string | null;
  pick?: PickRule | null;
  prices?: OptionPrice[];
  /**
     * Opaque. A save that sends the revision it read is refused (409
     * `CHOICE_CHANGED`) when someone saved in between.
     * @nullable
     */
  revision?: string | null;
  sort?: number;
  stock: StockRule;
  template?: TemplateKey | null;
  used_on?: UsedOn[];
}
