/* eslint-disable */
// @ts-nocheck
import type { PutMappingRow } from './putMappingRow';

/**
 * `PUT /accounting/orgs/{org_id}/mapping`.
 */
export interface PutAccountMapping {
  /** The rows to set or remove. */
  rows: PutMappingRow[];
}
