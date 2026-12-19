/* eslint-disable */
// @ts-nocheck
import type { AgeState } from './ageState';

export interface FinishedGoodRow {
  age_state?: AgeState | null;
  /** @nullable */
  expires_on?: string | null;
  low: boolean;
  name: string;
  /** @nullable */
  oldest_in_on?: string | null;
  on_hand: number;
  org_ingredient_id: string;
  /** @nullable */
  par_max?: number | null;
  par_min: number;
  /** @nullable */
  shelf_life_days?: number | null;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
}
