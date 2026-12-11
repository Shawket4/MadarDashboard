/* eslint-disable */
// @ts-nocheck

/**
 * An optional field AS CHARGED (MONEY-7): its id and the unit price the till
 * put on the bill, in piastres. Read only where a line's prices are the
 * till's (a replay, a table bill's frozen line), exactly like an add-on's
 * `unit_price`.
 */
export interface ChargedOptional {
  optional_field_id: string;
  unit_price: number;
}
