/* eslint-disable */
// @ts-nocheck

/**
 * The answer to a cart send: the kitchen ticket it is on, `null` when the
 * branch has no kitchen screen to take it (the rule for a counter sale: `kds`
 * or `both` and a registered screen), when no line routes in `kds`, or when
 * the send is too old to be work (it waited in a till's queue).
 */
export interface CartSent {
  /** @nullable */
  kitchen_ticket_id?: string | null;
}
