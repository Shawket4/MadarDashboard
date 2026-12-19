/* eslint-disable */
// @ts-nocheck
import type { Subtype } from './subtype';

/**
 * `POST /accounting/orgs/{org_id}/accounts`. The type follows the subtype.
 */
export interface CreateAccount {
  /** The account code (1 to 16 of letters, digits, dot, dash). */
  code: string;
  /** Arabic name. */
  name_ar: string;
  /** English name. */
  name_en: string;
  /**
     * The parent account.
     * @nullable
     */
  parent_id?: string | null;
  /** The subtype. */
  subtype: Subtype;
}
