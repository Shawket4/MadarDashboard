/**
 * One idempotency key per ACT, kept until the act is known to have happened.
 *
 * A money-moving request from a public page (a delivery order, a table's round,
 * a counter stamp, redeem or gift) carries a key the client mints, and the
 * server answers a key it has already seen with what that key did, instead of
 * doing it again. That is the only protection against a lost response: the
 * server committed, the phone never heard back, and the customer taps again.
 * A phone has no outbox to dedupe against.
 *
 * So, for every such request:
 * - the SAME act tried again (after a timeout, a dropped connection, a refusal,
 *   a second tap) carries the SAME key. Never a fresh key per failure or per tap:
 *   then the server can never recognise the retry, and a lost response becomes
 *   a second order.
 * - a DIFFERENT act (the basket, the branch, where it goes, whose card changed)
 *   carries a NEW key. Reusing the old one would make the server answer with the
 *   old act and silently drop the change ("Sent", and the dessert never was).
 * - once the act is known to have happened (a success), its key is spent.
 *
 * `act` names the act: what makes two requests the same order, and nothing that
 * may change between two tries of one (a refreshed device token, the time). Keys
 * are kept per act, so going back to a basket that was already tried once gets
 * that try's key again; the server then either finds it (it went through) or
 * not (it did not), and both are right.
 *
 * `src/lib/idempotency-keys.test.ts` holds every keyed request to this.
 */
import { useEffect, useState } from "react";

/** A v4 UUID: the servers parse the key as one, and ignore anything else. */
export function newAttemptKey(): string {
  try {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {
    /* not a secure context: fall through */
  }
  const b = new Uint8Array(16);
  try {
    crypto.getRandomValues(b);
  } catch {
    for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  }
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** JSON with object keys sorted, so the same act always names itself the same way. */
export function actName(act: unknown): string {
  if (typeof act === "string") return act;
  return JSON.stringify(act, (_k, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}

export interface AttemptKeys {
  /** The key for this act: the one it was first tried with, else a new one. */
  keyFor(act: unknown): string;
  /** The act happened (the server said so): its key is spent. */
  settle(act: unknown): void;
  /** Forget every pending act (a new checkout starts). */
  reset(): void;
  /**
   * Whether this act already has a key from an earlier try whose outcome is
   * unknown: `keyFor` will hand that key back, so an "already" answer to it is
   * the earlier try landing (review r2 N2).
   */
  holds(act: unknown): boolean;
}

export function attemptKeys(mint: () => string = newAttemptKey): AttemptKeys {
  const keys = new Map<string, string>();
  return {
    keyFor(act) {
      const name = actName(act);
      let key = keys.get(name);
      if (!key) {
        key = mint();
        keys.set(name, key);
      }
      return key;
    },
    settle(act) {
      keys.delete(actName(act));
    },
    reset() {
      keys.clear();
    },
    holds(act) {
      return keys.has(actName(act));
    },
  };
}

/** `attemptKeys()` for the life of a component. */
export function useAttemptKeys(): AttemptKeys {
  const [keys] = useState(attemptKeys);
  return keys;
}

/**
 * A key for the IMMEDIATE retry of the last act, and for nothing later.
 *
 * Where the server answers a key it has seen with what that key did for as
 * long as it keeps it (the Rewards counter answers a stamp, redeem or gift key
 * for that member forever), a key kept past its retry is a hazard: sent again
 * on the member's next visit, a new stamp is answered "already" and lost, and a
 * new reward is answered "already" while the teller hands one over for free
 * (sweep review F1). So only one key is held: the last act's, while it has no
 * known outcome and is younger than `ttlMs`. `keyFor` of any other act, or of
 * the same act after the window, starts a new one; `settle` (the act's outcome
 * is known) and `reset` (another member) drop it.
 */
export function retryKey(ttlMs: number, mint: () => string = newAttemptKey, now: () => number = Date.now): AttemptKeys {
  let held: { name: string; key: string; at: number } | null = null;
  return {
    keyFor(act) {
      const name = actName(act);
      const at = now();
      if (!held || held.name !== name || at - held.at > ttlMs) held = { name, key: mint(), at };
      return held.key;
    },
    settle(act) {
      if (held?.name === actName(act)) held = null;
    },
    reset() {
      held = null;
    },
    holds(act) {
      return held !== null && held.name === actName(act) && now() - held.at <= ttlMs;
    },
  };
}

/** `retryKey(ttlMs)` for the life of a component. */
export function useRetryKey(ttlMs: number): AttemptKeys {
  const [keys] = useState(() => retryKey(ttlMs));
  return keys;
}

/**
 * `useAttemptKeys()` for a dialog: forgotten each time it opens, so one opening
 * is one form (the Flutter dashboard's `AttemptKeys`, one per dialog opening).
 * Save pressed again in the same opening, after an answer that never came,
 * carries the same key (sweep T4).
 */
export function useDialogAttemptKeys(open: boolean): AttemptKeys {
  const keys = useAttemptKeys();
  useEffect(() => {
    if (open) keys.reset();
  }, [open, keys]);
  return keys;
}
