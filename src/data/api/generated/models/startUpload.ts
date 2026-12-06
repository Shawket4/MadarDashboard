/* eslint-disable */
// @ts-nocheck
import type { DiagClaims } from './diagClaims';

export interface StartUpload {
  claims?: DiagClaims;
  /** Lowercase hex SHA-256 of the encrypted file. */
  sha256: string;
  /** Bytes of the encrypted file. */
  size: number;
}
