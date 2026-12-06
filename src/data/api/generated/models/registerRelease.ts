/* eslint-disable */
// @ts-nocheck

export interface RegisterRelease {
  /** `pos`, `staff`, ... */
  app: string;
  build: number;
  /** `android` | `ios` | `macos` | `windows` | ... */
  platform: string;
  /** Lowercase hex SHA-256 of the build's secret (the 64-hex string as the app sends it). */
  secret_sha256: string;
  version: string;
}
