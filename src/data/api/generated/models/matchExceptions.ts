/* eslint-disable */
// @ts-nocheck
import type { BilledNotReceived } from './billedNotReceived';
import type { ReceivedNotBilled } from './receivedNotBilled';
import type { WarnedBill } from './warnedBill';

/**
 * `GET .../reports/match-exceptions`.
 */
export interface MatchExceptions {
  billed_not_received: BilledNotReceived[];
  received_not_billed: ReceivedNotBilled[];
  warned_bills: WarnedBill[];
}
