/* eslint-disable */
// @ts-nocheck
import type { PaymentMethod } from './paymentMethod';

/**
 * `POST /purchasing/payments/{id}/post`.
 */
export interface PostPaymentRequest {
  method?: PaymentMethod | null;
  /** @nullable */
  paid_on?: string | null;
  /** @nullable */
  reference?: string | null;
}
