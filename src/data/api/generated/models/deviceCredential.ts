/* eslint-disable */
// @ts-nocheck

/**
 * A tablet's new credential, returned once.
 */
export interface DeviceCredential {
  device_id: string;
  /** Store it in the device vault; sent later as `X-Madar-Device-Token`. */
  device_token: string;
}
