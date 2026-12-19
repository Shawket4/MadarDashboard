/* eslint-disable */
// @ts-nocheck

export type ListProductionOrdersParams = {
  /** draft | in_progress | done | cancelled | voided; absent = all. */
  status?: string;
  /** Created at or after this instant (RFC 3339). */
  from?: string;
  /** Created before this instant (RFC 3339). */
  to?: string;
  /** Default 100, at most 500. */
  limit?: number;
  offset?: number;
};
