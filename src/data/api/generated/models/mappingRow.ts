/* eslint-disable */
// @ts-nocheck
import type { Role } from './role';
import type { Subtype } from './subtype';

/**
 * One row of the account mapping: a role (and what narrows it) and its account.
 */
export interface MappingRow {
  /**
     * The mapped account, if any.
     * @nullable
     */
  account_id?: string | null;
  /** The subtypes an account may have to be mapped here. */
  allowed: Subtype[];
  /**
     * The template's default account for this row.
     * @nullable
     */
  default_account_id?: string | null;
  /**
     * What narrows the role: a payment method name, a branch id, a payout type,
     * a supplier payment method, an expense category; empty is the org default.
     */
  ref?: string;
  /** A label for `ref` (method label, branch name, or the words key of a type). */
  ref_label: string;
  /** True when posting cannot work without this row. */
  required: boolean;
  /** The role. */
  role: Role;
}
