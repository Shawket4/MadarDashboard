/* eslint-disable */
// @ts-nocheck
import type { ReorderLine } from './reorderLine';

/**
 * Reorder suggestions grouped by location and the ingredient's default
 * supplier so the dashboard can raise one draft PO per place and supplier.
 */
export interface ReorderSuggestion {
  /** The location (branch, warehouse or factory) the lines are for. */
  branch_id: string;
  /**
     * `branch`, `warehouse` or `factory` (a factory is its own kind and buys
     * like a warehouse, RELEASE-D §5.1b).
     */
  branch_kind: string;
  branch_name: string;
  lines: ReorderLine[];
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_name?: string | null;
}
