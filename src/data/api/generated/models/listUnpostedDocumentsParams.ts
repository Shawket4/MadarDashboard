/* eslint-disable */
// @ts-nocheck
import type { SourceType } from './sourceType';

export type ListUnpostedDocumentsParams = {
  /** Only this location. */
  branch_id?: string;
  /** Only this source type. */
  source_type?: SourceType;
};
