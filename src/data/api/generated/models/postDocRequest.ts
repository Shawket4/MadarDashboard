/* eslint-disable */
// @ts-nocheck

/**
 * `POST /purchasing/docs/{id}/post`. `approve` is needed when the organization blocks on warnings and the bill has some (and requires `purchasing.bills.approve`).
 */
export interface PostDocRequest {
  /** @nullable */
  approve?: boolean | null;
}
