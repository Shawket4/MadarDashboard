/* eslint-disable */
// @ts-nocheck
import type { Audience } from './audience';
import type { Message } from './message';

export interface BroadcastInput {
  audience?: Audience;
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never sent twice.
     * @nullable
     */
  client_ref?: string | null;
  /**
     * One per message the composer sends (8 to 64 letters, digits or dashes),
     * kept across its retries: a key already used in this shop answers the
     * broadcast it created and sends nothing again.
     * @nullable
     */
  idempotency_key?: string | null;
  message: Message;
  /**
     * Absent = now. Otherwise 5 minutes to 30 days ahead.
     * @nullable
     */
  scheduled_for?: string | null;
  /** Also WhatsApp members with no card in a wallet (costs the shop). */
  whatsapp_fallback?: boolean;
}
