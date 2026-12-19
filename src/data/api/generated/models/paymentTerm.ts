/* eslint-disable */
// @ts-nocheck
import type { PaymentTermLine } from './paymentTermLine';

/**
 * A payment term ("half in 30 days, the rest in 60").
 */
export interface PaymentTerm {
  created_at: string;
  id: string;
  is_active: boolean;
  lines: PaymentTermLine[];
  name: string;
  /** @nullable */
  note?: string | null;
  org_id: string;
  updated_at: string;
}
