/* eslint-disable */
// @ts-nocheck
import type { AssetBundleRef } from './assetBundleRef';
import type { LedgerWindow } from './ledgerWindow';
import type { PullChange } from './pullChange';
import type { PullResponseChecksums } from './pullResponseChecksums';
import type { PullResponseData } from './pullResponseData';
import type { SnapshotCursor } from './snapshotCursor';

/**
 * Any `/sync/pull` response (incremental, resync or full).
 */
export interface PullResponse {
  asset_bundle?: AssetBundleRef | null;
  changes?: PullChange[];
  checksums?: PullResponseChecksums;
  data?: PullResponseData;
  full: boolean;
  has_more: boolean;
  /**
     * v2: how long (hours) a ledger row stays on the incremental feed; a
     * cursor older than that is answered `resync_required`.
     * @nullable
     */
  ledger_retention_hours?: number | null;
  ledger_window?: LedgerWindow | null;
  /** @nullable */
  next?: number | null;
  /**
     * The negotiated sync protocol; only when the request named one.
     * @minimum 0
     * @nullable
     */
  protocol?: number | null;
  resync_required?: boolean;
  /**
     * The replay ops this server takes that an older one refuses, for a
     * client that names a protocol. A till queues such an op only once it has
     * heard its name here (review U1: an older server answers an unknown op
     * 400, which dead-letters it).
     */
  server_features?: string[];
  server_time: string;
  /** @nullable */
  since?: number | null;
  snapshot_cursor?: SnapshotCursor | null;
  types?: string[];
}
