/* eslint-disable */
// @ts-nocheck

export type ExportPeriodCsvParams = {
  /**
   * `bank` (a transfer file: name, account, amount) · `wallet` (numbers
   * and amounts) · `cash` (the envelope list: name and amount, nobody with
   * 0 to pay); omitted = everyone, every figure (PAY-8).
   */
  method?: string;
};
