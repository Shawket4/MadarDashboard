/* eslint-disable */
// @ts-nocheck
import type { OfflinePinV2 } from './offlinePinV2';

export interface OfflineTellerCredential {
  is_active: boolean;
  name: string;
  /**
     * argon2id verifier of the user's PIN (derived at online login). `null`
     * until the user has logged in online at least once. Always `null` in a
     * bundle served to a device (sweep 2026-12-11, AUTH-3): its verifier is
     * `offline_pin_v2`, which only that device can use.
     * @nullable
     */
  offline_pin_hash?: string | null;
  offline_pin_v2?: OfflinePinV2 | null;
  /**
     * PIN-login role: `teller`, `waiter`, or `kitchen`. The device uses this to
     * route the offline session (a waiter lands on tickets, a kitchen device on
     * the KDS) without re-querying the backend.
     */
  role: string;
  user_id: string;
}
