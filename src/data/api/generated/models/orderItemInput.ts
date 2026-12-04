/* eslint-disable */
// @ts-nocheck
import type { AddonInput } from './addonInput';
import type { ComboInput } from './comboInput';
import type { StaffDrinkLine } from './staffDrinkLine';

export interface OrderItemInput {
  addons?: AddonInput[];
  combo?: null | ComboInput;
  /** @nullable */
  menu_item_id?: string | null;
  /** @nullable */
  notes?: string | null;
  optional_field_ids?: string[];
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
  staff_drink?: null | StaffDrinkLine;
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
