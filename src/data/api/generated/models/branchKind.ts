/* eslint-disable */
// @ts-nocheck

/**
 * What a `branches` row is. Only a branch sells. A warehouse holds stock; a
 * factory (Release D, owner 2026-12-19: its own kind, not a warehouse with a
 * switch) holds stock and makes goods with production orders. Neither sells.
 */
export type BranchKind = typeof BranchKind[keyof typeof BranchKind];


export const BranchKind = {
  branch: 'branch',
  warehouse: 'warehouse',
  factory: 'factory',
} as const;
