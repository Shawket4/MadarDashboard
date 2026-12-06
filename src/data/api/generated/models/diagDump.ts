/* eslint-disable */
// @ts-nocheck
import type { DiagDumpClaims } from './diagDumpClaims';
import type { DiagReleaseRef } from './diagReleaseRef';

export interface DiagDump {
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  branch_name?: string | null;
  /** What the device said about itself. */
  claims: DiagDumpClaims;
  /** @nullable */
  client_ip?: string | null;
  /** @nullable */
  completed_at?: string | null;
  /** @nullable */
  device_id?: string | null;
  /** The file on the API host: `<DIAG_DIR>/dumps/<file_name>` (complete dumps). */
  file_name: string;
  id: string;
  org_id: string;
  org_name: string;
  received: number;
  release: DiagReleaseRef;
  request_id: string;
  sha256: string;
  size: number;
  started_at: string;
  /** `receiving` | `complete` | `abandoned` | `expired`. */
  state: string;
}
