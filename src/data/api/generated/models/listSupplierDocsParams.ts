/* eslint-disable */
// @ts-nocheck
import type { DocKind } from './docKind';
import type { DocStatus } from './docStatus';
import type { PayState } from './payState';

export type ListSupplierDocsParams = {
  kind?: DocKind;
  status?: DocStatus;
  supplier_id?: string;
  branch_id?: string;
  pay_state?: PayState;
  on_hold?: boolean;
  from?: string;
  to?: string;
  q?: string;
  limit?: number;
  offset?: number;
};
