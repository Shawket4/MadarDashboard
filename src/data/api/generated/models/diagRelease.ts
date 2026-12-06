/* eslint-disable */
// @ts-nocheck

export interface DiagRelease {
  app: string;
  build: number;
  created_at: string;
  /** Dumps uploaded with this build's secret. */
  dumps: number;
  id: string;
  platform: string;
  /** @nullable */
  revoked_at?: string | null;
  version: string;
}
