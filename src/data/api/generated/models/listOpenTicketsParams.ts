/* eslint-disable */
// @ts-nocheck

export type ListOpenTicketsParams = {
  branch_id: string;
  /** `open` (the default: live bills only), `settled`, `voided`, or `all`. */
  status?: string;
};
