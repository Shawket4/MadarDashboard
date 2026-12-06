/* eslint-disable */
// @ts-nocheck

export interface RegisteredRelease {
  /** `false` when this hash was already registered (the call is idempotent). */
  created: boolean;
  id: string;
}
