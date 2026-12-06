/* eslint-disable */
// @ts-nocheck

/**
 * What a device says about itself. Claims only: stored for the owner to read,
 * never used to decide where a dump is filed. Unknown keys are dropped and
 * every value is cut to 200 characters.
 */
export interface DiagClaims {
  /** @nullable */
  app?: string | null;
  /** @nullable */
  app_version?: string | null;
  /** @nullable */
  branch_id?: string | null;
  /**
     * `cold` | `live` | `remote` | `boot_failure` | `crash_loop`.
     * @nullable
     */
  capture?: string | null;
  /** @nullable */
  device_code?: string | null;
  /** @nullable */
  device_id?: string | null;
  /** @nullable */
  device_model?: string | null;
  /** @nullable */
  install_id?: string | null;
  /** @nullable */
  org_id?: string | null;
  /** @nullable */
  os_version?: string | null;
  /** @nullable */
  platform?: string | null;
}
