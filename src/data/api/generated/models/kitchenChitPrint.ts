/* eslint-disable */
// @ts-nocheck

/**
 * When a till prints kitchen chits (owner, 2026-12-18). The organisation sets
 * it (`organizations.kitchen_chit_print`); a branch may override it
 * (`branches.kitchen_chit_print`, NULL follows). Resolved in SQL as
 * `COALESCE(b.kitchen_chit_print, o.kitchen_chit_print)`.
 */
export type KitchenChitPrint = typeof KitchenChitPrint[keyof typeof KitchenChitPrint];


export const KitchenChitPrint = {
  auto_after_receipt: 'auto_after_receipt',
  on_tap: 'on_tap',
} as const;
