/* eslint-disable */
// @ts-nocheck

export interface SwapTablesRequest {
  branch_id: string;
  /**
     * The till's own id for this swap (its outbox op id). A swap already
     * applied under this id answers again without moving anything, so a
     * resend after a lost answer cannot swap the parties back. Additive:
     * absent, every call swaps, as before.
     * @nullable
     */
  id?: string | null;
  table_a: string;
  table_b: string;
}
