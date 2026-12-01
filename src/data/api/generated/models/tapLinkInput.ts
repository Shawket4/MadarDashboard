/* eslint-disable */
// @ts-nocheck

export interface TapLinkInput {
  /** The stand's code. */
  code: string;
  /**
     * From `/public/otp/verify`: proof this device owns `phone`. Always
     * required here, whatever the shop's sign-up setting: linking a browser to
     * an EXISTING member hands it that member's identity at the till.
     */
  device_token: string;
  phone: string;
}
