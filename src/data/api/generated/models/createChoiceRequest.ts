/* eslint-disable */
// @ts-nocheck
import type { ChoiceDoc } from './choiceDoc';

/**
 * `POST /choices`: the document, and the client's key for this act (sweep T4). A create sent again
 * after its answer was lost is the SAME create, answered with the first answer: never a second choice.
 */
export type CreateChoiceRequest = ChoiceDoc & ({
  /**
     * Client-minted idempotency key (a v4 UUID made once per act and kept across its retries).
     * @nullable
     */
  client_ref?: string | null;
});
