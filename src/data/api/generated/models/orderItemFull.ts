/* eslint-disable */
// @ts-nocheck
import type { OrderItem } from './orderItem';
import type { OrderItemAddon } from './orderItemAddon';
import type { OrderItemOptional } from './orderItemOptional';
import type { ServedBy } from './servedBy';

export type OrderItemFull = OrderItem & ({
  addons: OrderItemAddon[];
  optionals: OrderItemOptional[];
  /**
     * Why a covered line was free: `reward` (paid for with points or stamps)
     * or `gift` (the member's birthday gift), so a reprint and history can
     * say which. Absent on a line nothing covered. Additive.
     * @nullable
     */
  reward_source?: string | null;
  /**
     * Who served this line's units, on a sale split across people
     * (`orders::serve_split`): the units add up to `quantity`. On a combo it
     * sits on the header line. Absent on every other line. Additive.
     */
  served_by?: ServedBy[];
});
