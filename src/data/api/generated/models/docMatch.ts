/* eslint-disable */
// @ts-nocheck
import type { BillControl } from './billControl';
import type { DocMatchLine } from './docMatchLine';
import type { MatchWarning } from './matchWarning';

/**
 * `GET /purchasing/docs/{id}/match`.
 */
export interface DocMatch {
  bill_control: BillControl;
  blocks_posting: boolean;
  can_approve: boolean;
  doc_id: string;
  lines: DocMatchLine[];
  match_blocks: boolean;
  tolerance_bp: number;
  /** Document level: duplicate number. */
  warnings: MatchWarning[];
}
