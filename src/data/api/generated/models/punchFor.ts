/* eslint-disable */
// @ts-nocheck
import type { OfflineStamp } from './offlineStamp';

export interface PunchFor {
  /**
     * What the manager meant: `in` or `out`, from what their screen showed
     * when they tapped (APPS-U5). Queued and drained after the person's own
     * phone changed things, a punch that would now do the opposite is
     * refused (409 `PUNCH_DIRECTION_CHANGED`) instead. Omitted (older apps):
     * the server decides from whether a shift is open, as before.
     * @nullable
     */
  direction?: string | null;
  employee_id: string;
  offline?: OfflineStamp | null;
  /**
     * Required (CL-13): a dead phone, a forgotten one. Missing reads as
     * blank, so the answer is "A reason is required." (Mac E2E BC-4).
     */
  reason?: string;
}
