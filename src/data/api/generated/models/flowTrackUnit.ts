/* eslint-disable */
// @ts-nocheck
import type { FlowTrackItem } from './flowTrackItem';

export interface FlowTrackUnit {
  /** @nullable */
  done_at?: string | null;
  items: FlowTrackItem[];
  /** `counter` or `round`. */
  kind: string;
  /** @nullable */
  ready_at?: string | null;
  /** @nullable */
  round_number?: number | null;
  started_at: string;
  /** `preparing`, `ready`, `handed_over`, `closed_at_till_close`, `cancelled`. */
  step: string;
}
