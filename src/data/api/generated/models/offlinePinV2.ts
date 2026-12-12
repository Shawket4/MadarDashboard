/* eslint-disable */
// @ts-nocheck

/**
 * A device's own PIN verifier for one person (sweep 2026-12-11, AUTH-3).
 */
export interface OfflinePinV2 {
  /** argon2id over that, with this device's key as the secret. */
  phc: string;
  /**
     * The person's stored verifier without its hash: argon2id parameters and
     * salt to recompute it from a typed PIN.
     */
  pre: string;
}
