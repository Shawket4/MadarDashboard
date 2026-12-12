/* eslint-disable */
// @ts-nocheck
import type { AddonInput } from './addonInput';
import type { ChargedOptional } from './chargedOptional';
import type { ComboInput } from './comboInput';
import type { StaffDrinkLine } from './staffDrinkLine';

export interface OrderItemInput {
  addons?: AddonInput[];
  combo?: ComboInput | null;
  /** @nullable */
  menu_item_id?: string | null;
  /** @nullable */
  notes?: string | null;
  optional_field_ids?: string[];
  /**
     * What each optional field on `optional_field_ids` was CHARGED (MONEY-7),
     * read only where the line's prices are the till's — a replay, a table
     * bill's frozen line — as `unit_price` and the add-ons' prices are. A
     * table line freezes them when it is fired, so a price changed (or a
     * field switched off) before the settle no longer moves the bill.
     * Additive: absent, today's catalogue price stands, as before.
     */
  optional_prices?: ChargedOptional[];
  quantity: number;
  /**
     * Where THIS line is going, when it differs from the cart:
     * `"takeaway"` or `"dine_in"`. Absent (or anything else) ⇒ as the order's
     * `service_mode` says. Same single effect: no packaging comes off stock
     * for a dine-in line. Additive; older tills omit it.
     * @nullable
     */
  service_mode?: string | null;
  /** @nullable */
  size_label?: string | null;
  staff_drink?: StaffDrinkLine | null;
  /**
     * What the customer was actually charged, in piastres.
     *
     * Read ONLY when a queued offline sale is replayed — see [`ClientPrices`].
     * On the live path the server prices the line and this is ignored, so a
     * till cannot charge a price of its own choosing and no manual override
     * exists to let anyone try.
     * @nullable
     */
  unit_price?: number | null;
}
