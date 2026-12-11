/* eslint-disable */
// @ts-nocheck
import type { AssetRef } from './assetRef';

export interface AssetJobResult {
  full?: AssetRef | null;
  pos: AssetRef;
  variants: AssetRef[];
}
