/* eslint-disable */
// @ts-nocheck

export interface OpenRequest {
  /**
     * Required for `branch`; for `device`, taken from the device.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * Required for `device`.
     * @nullable
     */
  device_id?: string | null;
  /**
     * 5 to 120; default 30.
     * @nullable
     */
  minutes?: number | null;
  /**
     * `device` (only this device, which must prove itself) | `branch` (a device
     * of this branch) | `anyone` (any genuine build).
     */
  mode: string;
  /** @nullable */
  note?: string | null;
  /** Where a dump that fills it is filed. */
  org_id: string;
}
