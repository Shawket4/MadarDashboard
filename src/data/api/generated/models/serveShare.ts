/* eslint-disable */
// @ts-nocheck

/**
 * One person's part of a sale split across the people who served it. Each
 * figure, added over the people, is the order's own, to the minor unit.
 */
export interface ServeShare {
  delivery_fee: number;
  discount: number;
  /**
     * The person's name; `null` when they are gone.
     * @nullable
     */
  name?: string | null;
  person: string;
  /** Their part of the money refunded against the sale so far. */
  refunded: number;
  service_charge: number;
  subtotal: number;
  tax: number;
  /** Their part of `tip_amount`. */
  tip: number;
  /** Their part of `total_amount`. */
  total: number;
  /** The units they served. */
  units: number;
}
