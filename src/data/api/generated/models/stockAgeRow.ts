/* eslint-disable */
// @ts-nocheck
import type { AgeState } from './ageState';

/**
 * One row of `GET /production/branches/{branch_id}/stock-age`.
 */
export interface StockAgeRow {
  age_days: number;
  age_state: AgeState;
  expires_on: string;
  name: string;
  oldest_in_on: string;
  on_hand: number;
  org_ingredient_id: string;
  shelf_life_days: number;
  unit: string;
}
