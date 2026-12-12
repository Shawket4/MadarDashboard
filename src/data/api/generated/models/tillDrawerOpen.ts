/* eslint-disable */
// @ts-nocheck

/**
 * One press of "Open drawer", as the till report lists it.
 */
export interface TillDrawerOpen {
  /**
     * The device's short code (`T1`), when it is registered.
     * @nullable
     */
  device_code?: string | null;
  /** @nullable */
  device_id?: string | null;
  id: string;
  opened_at: string;
  opened_by: string;
  /** @nullable */
  opened_by_name?: string | null;
}
