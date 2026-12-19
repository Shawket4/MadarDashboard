/* eslint-disable */
// @ts-nocheck

/**
 * The source types the poster knows (contract table B).
 */
export type SourceType = typeof SourceType[keyof typeof SourceType];


export const SourceType = {
  pos_day: 'pos_day',
  stock_day: 'stock_day',
  purchase: 'purchase',
  purchase_return: 'purchase_return',
  stocktake: 'stocktake',
  transfer: 'transfer',
  production_order: 'production_order',
  supplier_doc: 'supplier_doc',
  supplier_payment: 'supplier_payment',
  till_cash_day: 'till_cash_day',
  till_close: 'till_close',
  stock_valuation: 'stock_valuation',
  manual: 'manual',
} as const;
