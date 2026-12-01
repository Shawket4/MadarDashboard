/* eslint-disable */
// @ts-nocheck

export interface TapStandInput {
  branch_id: string;
  /**
     * The one till it rings; absent: every till at the branch.
     * @nullable
     */
  device_id?: string | null;
  name: string;
}
