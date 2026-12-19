/* eslint-disable */
// @ts-nocheck
import type { DueMode } from './dueMode';
import type { TermLineKind } from './termLineKind';

/**
 * A payment-term line in a request. The LAST line takes the remainder whatever its value.
 */
export interface PaymentTermLineInput {
  /** @nullable */
  amount?: number | null;
  /** @nullable */
  day_of_month?: number | null;
  /** @nullable */
  days?: number | null;
  due_mode: DueMode;
  kind: TermLineKind;
  /** @nullable */
  percent_bp?: number | null;
}
