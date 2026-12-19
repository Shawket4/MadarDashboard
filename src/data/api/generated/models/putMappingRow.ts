/* eslint-disable */
// @ts-nocheck
import type { Role } from './role';

/**
 * One row of a mapping change.
 */
export interface PutMappingRow {
  /**
     * The account to map; `null` removes the row (it falls back to the default).
     * @nullable
     */
  account_id?: string | null;
  /** What narrows the role (see [`MappingRow::ref_`]). */
  ref?: string;
  /** The role. */
  role: Role;
}
