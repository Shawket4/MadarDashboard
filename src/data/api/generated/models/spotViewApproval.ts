/* eslint-disable */
// @ts-nocheck

/**
 * A one-time unlock minted on the till: someone holding
 * `till.cash_spot_check` typed their PIN.
 */
export interface SpotViewApproval {
  approver_id: string;
  /** Always `till.cash_spot_check`. */
  capability: string;
  id: string;
  /**
     * The server's token for it (`POST /auth/approver`): required live since
     * the sweep 2026-12-11 (`authz::approval`).
     * @nullable
     */
  token?: string | null;
}
