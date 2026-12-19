/* eslint-disable */
// @ts-nocheck
import type { LocationMarkup } from './locationMarkup';
import type { TransferPricing } from './transferPricing';
import type { TransferRule } from './transferRule';

export interface OrgInventorySettings {
  /**
     * Stock-count variance tolerance (percent). A row counted short of book
     * stock by at least this percent is flagged and needs a reason. A row
     * counted above book stock is flagged only at double the book or more.
     */
  stocktake_variance_threshold_pct: number;
  /**
     * A transfer worth at least this (piastres) needs the approve capability
     * to be accepted. `null` = no limit.
     * @nullable
     */
  transfer_approve_over?: number | null;
  /** Short or over lines wait for a settle. */
  transfer_difference_review?: boolean;
  /**
     * Every live location with its own markup (`null` follows the organisation),
     * ordered kind then name.
     */
  transfer_location_markups?: LocationMarkup[];
  /** The organisation's markup, basis points (0..=50000). */
  transfer_markup_bp?: number;
  /** Hours in transit before a transfer counts as late (1..=720). */
  transfer_overdue_hours?: number;
  /** A transfer may be received in several parts. */
  transfer_partial_receive?: boolean;
  /** `cost` or `cost_plus`. */
  transfer_pricing?: TransferPricing;
  /** Who may start a transfer: `open` (today) or `request_accept`. */
  transfer_rule?: TransferRule;
}
