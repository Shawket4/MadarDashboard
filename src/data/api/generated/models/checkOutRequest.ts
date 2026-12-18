/* eslint-disable */
// @ts-nocheck
import type { OfflineStamp } from './offlineStamp';

export interface CheckOutRequest {
  /**
     * The fix's reported accuracy, metres (CL-9).
     * @nullable
     */
  accuracy_meters?: number | null;
  /**
     * The staff app's queued op id, its idempotency key (sweep T4): a
     * check-out sent again after its first try landed is answered with that
     * first answer.
     * @nullable
     */
  client_ref?: string | null;
  /**
     * The OS's mock-location marker for this fix (CL-9).
     * @nullable
     */
  is_mock?: boolean | null;
  /** @nullable */
  latitude?: number | null;
  /** @nullable */
  longitude?: number | null;
  offline?: OfflineStamp | null;
  /**
     * The phone's own clock when the person tapped (review r3 S4). Never
     * dates the punch: only proposed to a manager when a queued check-out
     * after a reboot can't be placed by the server.
     * @nullable
     */
  tapped_at?: string | null;
}
