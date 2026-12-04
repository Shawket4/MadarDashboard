/* eslint-disable */
// @ts-nocheck
import type { FlowTrackUnit } from './flowTrackUnit';

/**
 * What a receipt's tracking page shows. Nothing personal: no customer name,
 * no phone, no prices, nobody's name.
 */
export interface FlowTrack {
  branch_name: string;
  /** The server's clock for this answer. */
  now: string;
  /** @nullable */
  order_number?: number | null;
  /** @nullable */
  order_ref?: string | null;
  shop_name: string;
  /**
     * The branch's effective time zone (IANA name): the page shows every
     * time on the shop's clock, never the phone's.
     */
  timezone: string;
  /**
     * The order's units, oldest first (one for a counter sale; one per fired
     * round for a dine-in bill).
     */
  units: FlowTrackUnit[];
}
