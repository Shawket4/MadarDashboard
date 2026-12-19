/* eslint-disable */
// @ts-nocheck

/**
 * `POST /purchasing/docs/{id}/hold`.
 */
export interface HoldRequest {
  /** @nullable */
  note?: string | null;
  on_hold: boolean;
}
