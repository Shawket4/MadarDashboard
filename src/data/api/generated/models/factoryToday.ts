/* eslint-disable */
// @ts-nocheck
import type { FinishedGoodRow } from './finishedGoodRow';
import type { MadeTodayRow } from './madeTodayRow';
import type { ProductionOrder } from './productionOrder';
import type { ShortageRow } from './shortageRow';

/**
 * `GET /production/branches/{branch_id}/today`.
 */
export interface FactoryToday {
  branch_id: string;
  date: string;
  /** Transfers `draft` with this location as source. */
  dispatch_queue: number;
  /** Draft + in-progress due today, overdue or undated; no inputs. */
  due: ProductionOrder[];
  /** `expiring_today` or `expired`. */
  expiring: FinishedGoodRow[];
  finished_goods: FinishedGoodRow[];
  in_progress: number;
  made_today: MadeTodayRow[];
  made_today_total: number;
  /** Transfers `requested` with this location as source. */
  requests_waiting: number;
  /** Inputs short for open orders, else for one batch of each low good. */
  shortages: ShortageRow[];
}
