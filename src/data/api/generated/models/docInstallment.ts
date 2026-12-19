/* eslint-disable */
// @ts-nocheck

/**
 * One frozen installment of a posted bill.
 */
export interface DocInstallment {
  allocated: number;
  amount: number;
  due_date: string;
  id: string;
  residual: number;
  seq: number;
}
