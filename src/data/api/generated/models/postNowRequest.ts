/* eslint-disable */
// @ts-nocheck

/**
 * `POST /accounting/orgs/{org_id}/post-now`.
 */
export interface PostNowRequest {
  /**
     * Only these sources; empty or absent is the whole org.
     * @nullable
     */
  source_ids?: string[] | null;
}
