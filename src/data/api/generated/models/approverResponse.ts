/* eslint-disable */
// @ts-nocheck

export interface ApproverResponse {
  /**
     * The approval's id, when `capability` was asked (= the token's).
     * @nullable
     */
  approval_id?: string | null;
  /**
     * The signed approval to carry on the act (`ReplayApproval.token`). Opaque
     * to the till.
     * @nullable
     */
  approval_token?: string | null;
  /**
     * When the approval stops covering an act done after it.
     * @nullable
     */
  expires_at?: string | null;
  name: string;
  user_id: string;
}
