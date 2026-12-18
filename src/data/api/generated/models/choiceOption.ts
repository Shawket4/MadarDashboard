/* eslint-disable */
// @ts-nocheck
import type { RecipeLine } from './recipeLine';
import type { SaleRecord } from './saleRecord';

/**
 * One option of a list choice.
 */
export interface ChoiceOption {
  /**
     * The option's id. The CLIENT makes the id of a new option (a v4 uuid),
     * so prices and allow-lists in the same document can name it. It equals
     * the old add-on id: tills send it, history keys on it.
     */
  id: string;
  is_active?: boolean;
  name: string;
  /** @nullable */
  name_ar?: string | null;
  /**
     * What a `replace` option pours (`replaces_ingredient_id`).
     * @nullable
     */
  pours_ingredient_id?: string | null;
  /** Piastres. */
  price?: number;
  recipe?: RecipeLine[];
  sale_record?: SaleRecord | null;
  /** The staff-drink allowance of a required list (`is_default`). */
  staff_default?: boolean;
  /**
     * "Without cashews": the drink's own lines of it are not deducted
     * (`removes_ingredient_id`).
     * @nullable
     */
  takes_out_ingredient_id?: string | null;
}
