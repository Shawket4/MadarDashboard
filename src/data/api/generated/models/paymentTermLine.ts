/* eslint-disable */
// @ts-nocheck
import type { DueMode } from './dueMode';
import type { TermLineKind } from './termLineKind';

/**
 * One line of a payment term.
 */
export interface PaymentTermLine {
  /** @nullable */
  amount?: number | null;
  /** @nullable */
  day_of_month?: number | null;
  days: number;
  due_mode: DueMode;
  id: string;
  kind: TermLineKind;
  /** @nullable */
  percent_bp?: number | null;
  seq: number;
}
