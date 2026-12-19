/* eslint-disable */
// @ts-nocheck

/**
 * The mapping roles: what a rule's line is for. The org's mapping points a
 * `(role, ref)` at an account (section D of the contract).
 */
export type Role = typeof Role[keyof typeof Role];


export const Role = {
  tender: 'tender',
  till_cash: 'till_cash',
  safe_cash: 'safe_cash',
  inventory: 'inventory',
  goods_in_transit: 'goods_in_transit',
  vat_output: 'vat_output',
  vat_input: 'vat_input',
  sales: 'sales',
  service_charge: 'service_charge',
  delivery_fees: 'delivery_fees',
  discounts: 'discounts',
  refunds: 'refunds',
  tips_payable: 'tips_payable',
  cogs: 'cogs',
  waste: 'waste',
  staff_meals: 'staff_meals',
  stock_count_diff: 'stock_count_diff',
  stock_valuation_diff: 'stock_valuation_diff',
  transfer_differences: 'transfer_differences',
  ppv: 'ppv',
  production_variance: 'production_variance',
  production_overhead: 'production_overhead',
  grni: 'grni',
  ap: 'ap',
  pay_method: 'pay_method',
  payout: 'payout',
  pay_in: 'pay_in',
  employee_advances: 'employee_advances',
  expense: 'expense',
  cash_over_short: 'cash_over_short',
  opening_balance: 'opening_balance',
  retained_earnings: 'retained_earnings',
  rounding: 'rounding',
} as const;
