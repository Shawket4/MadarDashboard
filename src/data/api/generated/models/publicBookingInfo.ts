/* eslint-disable */
// @ts-nocheck
import type { HoursEntry } from './hoursEntry';

export interface PublicBookingInfo {
  blackout_dates: string[];
  branch_id: string;
  branch_name: string;
  default_duration_minutes: number;
  enabled: boolean;
  horizon_days: number;
  hours: HoursEntry[];
  lead_time_minutes: number;
  max_party: number;
  min_party: number;
  /**
     * The shop the branch belongs to: the booking page shows "not found"
     * when it differs from the shop in its address, rather than one shop's
     * branding over another's branch (sweep 2026-12-12, CUST-U20). Additive.
     */
  org_id: string;
  org_name: string;
  require_otp: boolean;
  slot_minutes: number;
  timezone: string;
  /** Today's service date in the branch zone (the picker's floor). */
  today: string;
}
