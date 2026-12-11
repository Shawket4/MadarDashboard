/**
 * Auth headers for `fetch`-based streaming.
 *
 * `fetch` bypasses the axios interceptors, so anything streaming (SSE) has to
 * attach the same headers itself: `scopeHeaders()`, the very ones the
 * interceptor sets, so a streamed answer is scoped exactly as a non-streamed one
 * (the org, and the selected branch or a branch manager's own). They once came
 * from the auth store's persisted entry, which never held the org or the
 * branch, and Basira answered for every branch (sweep WEB-2).
 *
 * The token is bootstrapped into that context from localStorage synchronously
 * (`client.ts`), so a stream opened on mount right after a hard refresh still
 * authenticates; the localStorage read below is only a last resort.
 *
 * Shared rather than copied: Basira and the floor board both need it, and an
 * auth header that drifts between two call sites fails in a way that looks like
 * a permissions bug.
 */
import { scopeHeaders } from "@/data/api/client";
import { LS_KEYS } from "@/data/config/constants";

export function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...extra, ...scopeHeaders() };
  if (!headers.Authorization) {
    try {
      const persisted = localStorage.getItem(LS_KEYS.auth);
      const token = persisted ? (JSON.parse(persisted) as { state?: { token?: string } }).state?.token : undefined;
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      /* An unreadable session surfaces as a 401, which callers already handle. */
    }
  }
  return headers;
}
