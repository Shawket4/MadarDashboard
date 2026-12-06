/* eslint-disable */
// @ts-nocheck

export interface UploadStarted {
  /**
     * Send chunks of at most this many bytes.
     * @minimum 0
     */
  chunk_size: number;
  /** @minimum 0 */
  max_size: number;
  /** Bytes already stored (non-zero when this resumed an earlier upload). */
  received: number;
  upload_id: string;
}
