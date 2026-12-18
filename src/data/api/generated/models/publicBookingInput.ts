/* eslint-disable */
// @ts-nocheck

export interface PublicBookingInput {
  branch_id: string;
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /**
     * From `/public/otp/verify`; required when the branch requires OTP.
     * @nullable
     */
  device_token?: string | null;
  guest_name: string;
  /** @nullable */
  locale?: string | null;
  /** @nullable */
  notes?: string | null;
  party_size: number;
  phone: string;
  starts_at: string;
}
