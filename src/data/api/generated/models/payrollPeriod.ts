/* eslint-disable */
// @ts-nocheck

export interface PayrollPeriod {
  /** @nullable */
  closed_at?: string | null;
  created_at: string;
  employee_count: number;
  end_date: string;
  /** @nullable */
  full_end?: string | null;
  /**
     * A bridge after the pay day changed (STAFF-8): the whole month it is
     * part of, first and last day. Its base and monthly lines are paid for
     * its days over that month's days. `null` = a full period.
     * @nullable
     */
  full_start?: string | null;
  /** @nullable */
  generated_at?: string | null;
  /** @nullable */
  generated_by?: string | null;
  id: string;
  name: string;
  org_id: string;
  /** @nullable */
  paid_at?: string | null;
  start_date: string;
  status: string;
  total_net_piastres: number;
  updated_at: string;
}
