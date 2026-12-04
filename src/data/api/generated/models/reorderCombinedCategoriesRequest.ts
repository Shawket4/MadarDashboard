/* eslint-disable */
// @ts-nocheck

export interface ReorderCombinedCategoriesRequest {
  /**
     * Omit to order the organization's; name a branch to order its own.
     * @nullable
     */
  branch_id?: string | null;
  /** Every combined category of that scope, in the wanted order. */
  ordered_ids: string[];
  org_id: string;
}
