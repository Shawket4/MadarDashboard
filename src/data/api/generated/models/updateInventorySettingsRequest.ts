/* eslint-disable */
// @ts-nocheck
import type { LocationMarkupInput } from './locationMarkupInput';
import type { TransferPricing } from './transferPricing';
import type { TransferRule } from './transferRule';

export interface UpdateInventorySettingsRequest {
  stocktake_variance_threshold_pct: number;
  /**
     * Absent keeps it, `null` clears it, a number (> 0, piastres) sets it.
     * @nullable
     */
  transfer_approve_over?: number | null;
  /** @nullable */
  transfer_difference_review?: boolean | null;
  /**
     * Sets each listed location's markup override (`markup_bp: null` clears
     * it). Locations not listed keep theirs.
     * @nullable
     */
  transfer_location_markups?: LocationMarkupInput[] | null;
  /**
     * Basis points, 0..=50000.
     * @nullable
     */
  transfer_markup_bp?: number | null;
  /**
     * Hours, 1..=720.
     * @nullable
     */
  transfer_overdue_hours?: number | null;
  /** @nullable */
  transfer_partial_receive?: boolean | null;
  transfer_pricing?: TransferPricing | null;
  transfer_rule?: TransferRule | null;
}
