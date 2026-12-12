/* eslint-disable */
// @ts-nocheck

export interface StaffOtpVerify {
  code: string;
  /**
     * This install of the app, made once and kept across sign-outs (review
     * N2): signing in again from it reuses its device, so a punch parked at
     * sign-out still carries a signed time that verifies. Older apps send
     * none: a new device each time, as before.
     * @nullable
     */
  install_id?: string | null;
  /** @nullable */
  model?: string | null;
  /**
     * The business to sign in to, when the number works at more than one (RO-5).
     * @nullable
     */
  org_id?: string | null;
  phone: string;
  /** @nullable */
  platform?: string | null;
}
