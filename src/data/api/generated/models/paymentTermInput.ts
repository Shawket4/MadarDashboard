/* eslint-disable */
// @ts-nocheck
import type { PaymentTermLineInput } from './paymentTermLineInput';

/**
 * `POST/PATCH` a payment term; `lines` replace all, at least one.
 */
export interface PaymentTermInput {
  /** @nullable */
  is_active?: boolean | null;
  lines: PaymentTermLineInput[];
  name: string;
  /** @nullable */
  note?: string | null;
}
