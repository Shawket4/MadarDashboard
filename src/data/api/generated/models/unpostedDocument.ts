/* eslint-disable */
// @ts-nocheck
import type { SourceType } from './sourceType';
import type { UnpostedDocumentReasonVars } from './unpostedDocumentReasonVars';

/**
 * A document the poster could not post, and why.
 */
export interface UnpostedDocument {
  /** How many times it tried. */
  attempts: number;
  /**
     * The location.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * The location's name.
     * @nullable
     */
  branch_name?: string | null;
  /**
     * The business date.
     * @nullable
     */
  business_date?: string | null;
  /** When the poster first saw it. */
  first_seen_at: string;
  /** When it last tried. */
  last_checked_at: string;
  /** `ACC_MAPPING_MISSING`, `ACC_ACCOUNT_ARCHIVED` or `ACC_RULE_FAILED`. */
  reason_code: string;
  /** The reason's variables (`{role, ref}`...). */
  reason_vars: UnpostedDocumentReasonVars;
  /** The source document or day stream. */
  source_id: string;
  /** Its display reference. */
  source_ref: string;
  /** The source type. */
  source_type: SourceType;
}
