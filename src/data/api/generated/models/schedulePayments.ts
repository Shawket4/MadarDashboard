/* eslint-disable */
// @ts-nocheck
import type { PaymentMethod } from './paymentMethod';
import type { ScheduleItem } from './scheduleItem';

/**
 * `POST /purchasing/orgs/{org_id}/payments/schedule`: one draft per (supplier, date).
 */
export interface SchedulePayments {
  /** @nullable */
  client_ref?: string | null;
  items: ScheduleItem[];
  method?: PaymentMethod | null;
}
