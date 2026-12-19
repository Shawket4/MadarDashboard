/* eslint-disable */
// @ts-nocheck
import type { Subtype } from './subtype';

/**
 * `PATCH /accounting/accounts/{id}`. Every field optional; an absent field is
 * unchanged and `parent_id: null` clears the parent.
 */
export interface UpdateAccount {
  /**
     * The new code.
     * @nullable
     */
  code?: string | null;
  /**
     * Archive (false) or restore (true) the account.
     * @nullable
     */
  is_active?: boolean | null;
  /**
     * The new Arabic name.
     * @nullable
     */
  name_ar?: string | null;
  /**
     * The new English name.
     * @nullable
     */
  name_en?: string | null;
  /**
     * The new parent; `null` clears it.
     * @nullable
     */
  parent_id?: string | null;
  subtype?: Subtype | null;
}
