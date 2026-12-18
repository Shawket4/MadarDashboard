/* eslint-disable */
// @ts-nocheck

/**
 * What a pay-out was FOR (owner, 2026-12-12): a LABEL for the pay-outs
 * analytics and the movement list. Never read by the drawer maths, P&L,
 * COGS, inventory, purchasing or payroll; only a `pay_out` carries one, and
 * none (`null`) reads as "Unspecified".
 */
export type PayoutType = typeof PayoutType[keyof typeof PayoutType];


export const PayoutType = {
  expense: 'expense',
  stock_purchase: 'stock_purchase',
  owner_withdrawal: 'owner_withdrawal',
  staff_payment: 'staff_payment',
  bank_deposit: 'bank_deposit',
} as const;
