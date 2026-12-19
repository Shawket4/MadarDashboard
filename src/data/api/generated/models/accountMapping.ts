/* eslint-disable */
// @ts-nocheck
import type { MappingRow } from './mappingRow';

/**
 * `GET /accounting/orgs/{org_id}/mapping`: every role crossed with every ref
 * the org has today.
 */
export interface AccountMapping {
  /** The rows. */
  rows: MappingRow[];
}
