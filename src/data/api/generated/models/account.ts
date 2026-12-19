/* eslint-disable */
// @ts-nocheck
import type { AccountType } from './accountType';
import type { Subtype } from './subtype';

/**
 * One account of the chart.
 */
export interface Account {
  /** The all-time balance, signed by the account's normal side. */
  balance: number;
  /** The account code (`1110`), unique per org. */
  code: string;
  /** The account. */
  id: string;
  /** False once archived. */
  is_active: boolean;
  /** The mapping roles that point at this account. */
  mapped_roles: string[];
  /** The name in the caller's language (`Accept-Language: ar` gives `name_ar`). */
  name: string;
  /** Arabic name. */
  name_ar: string;
  /** English name. */
  name_en: string;
  /** The organisation. */
  org_id: string;
  /**
     * The parent account (display grouping only).
     * @nullable
     */
  parent_id?: string | null;
  /** The subtype. */
  subtype: Subtype;
  /**
     * The template key of a seeded account.
     * @nullable
     */
  template_key?: string | null;
  /** The type, which follows the subtype. */
  type: AccountType;
  /** True when any journal line uses the account. */
  used: boolean;
}
