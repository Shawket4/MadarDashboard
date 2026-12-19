import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { env } from "@/data/config/env";
import { LS_KEYS } from "@/data/config/constants";
import { reportApiError } from "@/lib/report-error";

/**
 * Ambient context held outside React. The auth store writes to this on sign in/out;
 * interceptors read from it to inject headers. This keeps the axios client framework-agnostic
 * and avoids React-coupling for HTTP concerns.
 */
interface AmbientContext {
  token: string | null;
  orgId: string | null;
  branchId: string | null;
  onUnauthorized: (() => void) | null;
  /** Read again what the open pages show (after a save with no answer). */
  onUnconfirmedSave: (() => Promise<unknown>) | null;
}

const ctx: AmbientContext = {
  token: null,
  orgId: null,
  branchId: null,
  onUnauthorized: null,
  onUnconfirmedSave: null,
};

export const apiContext = {
  setToken: (token: string | null) => {
    ctx.token = token;
  },
  setOrg: (orgId: string | null) => {
    ctx.orgId = orgId;
  },
  setBranch: (branchId: string | null) => {
    ctx.branchId = branchId;
  },
  setOnUnauthorized: (fn: (() => void) | null) => {
    ctx.onUnauthorized = fn;
  },
  setOnUnconfirmedSave: (fn: (() => Promise<unknown>) | null) => {
    ctx.onUnconfirmedSave = fn;
  },
};

// ── A save that gets no answer ───────────────────────────────────────────────
// The same rule as the Flutter dashboard's OfflineTransport (sweep FDASH-W2-11,
// review B1/S2): a write that got no answer (no network, a timeout, a dropped
// connection after it was sent) may have been done. It is never worded "network
// error" (which invites the retry that records it twice): it says "Couldn't
// confirm the save — checking…" and the open pages are read again, so the person
// sees whether it landed. A POST that READS is never a save. The same save of an
// endpoint that takes no client key, sent again before anyone looked, is held
// until the re-read lands and refused once; the next press goes through.

/** POST endpoints that READ (a preview, a price check, a report query, a render, a lookup). */
export const READ_POSTS = [
  "/ai/chat",
  "/ai/chat/stream",
  "/auth/resolve-branch",
  "/choices/preview",
  "/combos/economics",
  "/exports/pdf",
  "/loyalty/birthday-preview",
  "/loyalty/broadcasts/audience",
  "/loyalty/card-design/preview",
  "/loyalty/lookup",
  "/loyalty/members/query",
  "/menu-items/{id}/preview",
  "/metrics/query",
  "/orders/preview-recipe",
  "/production/orders/{id}/preview",
  "/public/branches/{id}/cart-quote",
  "/public/tables/{id}/cart-quote",
  "/sync/pull",
] as const;

const readPostPatterns = READ_POSTS.map((t) => new RegExp(`^${t.replace(/\{[^}]+\}/g, "[^/]+")}$`));

/** Whether a request is a POST that reads ([READ_POSTS]). */
export const isReadPost = (method: string | undefined, url: string | undefined): boolean =>
  (method ?? "get").toLowerCase() === "post" && readPostPatterns.some((r) => r.test(String(url ?? "").split("?")[0]));

/** The axios code of a save held once because the same save got no answer a moment ago. */
export const SAVE_MAYBE_SAVED = "SAVE_MAYBE_SAVED";

type SaveConfig = InternalAxiosRequestConfig & { saveSignature?: string };
type SaveError = AxiosError & { saveUnconfirmed?: boolean };

/** A write that may have been done: one whose staff (not public) request got no answer. */
const confirmable = (config: InternalAxiosRequestConfig | undefined): boolean => {
  const method = (config?.method ?? "get").toLowerCase();
  if (method === "get" || method === "head" || method === "options") return false;
  if (String(config?.url ?? "").includes("/public/")) return false;
  return !isReadPost(method, config?.url);
};

/** JSON with sorted keys, so one save always names itself the same way. */
const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : x,
  ) ?? "";

/** What a save sent, for a POST whose endpoint takes no client key (a keyed POST is answered by the server; PUT, PATCH, DELETE say what the record is; an upload replaces). */
export function saveSignature(config: InternalAxiosRequestConfig): string | undefined {
  if ((config.method ?? "get").toLowerCase() !== "post" || !confirmable(config)) return undefined;
  const data = config.data as unknown;
  if (typeof FormData !== "undefined" && data instanceof FormData) return undefined;
  if (data && typeof data === "object" && ("client_ref" in data || "idempotency_key" in data)) {
    const keyed = data as { client_ref?: unknown; idempotency_key?: unknown };
    if (keyed.client_ref != null || keyed.idempotency_key != null) return undefined;
  }
  const h = config.headers as { has?: (k: string) => boolean } | undefined;
  if (h?.has?.("Idempotency-Key")) return undefined;
  try {
    return `${config.url} ${stable(data)}`;
  } catch {
    return `${config.url}`;
  }
}

const pendingSaves = new Set<string>();
let checking: Promise<void> | null = null;
let checkedAt = 0;
/** No second re-read sooner than this after one ends. */
const RECHECK_COOLDOWN_MS = 2_000;

/** The re-read after a save with no answer: one at a time (a save failing meanwhile shares it), never back to back. Reads never start one. */
export function recheckAfterUnconfirmedSave(): Promise<void> {
  if (checking) return checking;
  if (Date.now() - checkedAt < RECHECK_COOLDOWN_MS || !ctx.onUnconfirmedSave) return Promise.resolve();
  const run = ctx.onUnconfirmedSave;
  checking = Promise.resolve()
    .then(run)
    .then(
      () => undefined,
      () => undefined,
    )
    .finally(() => {
      checking = null;
      checkedAt = Date.now();
    });
  return checking;
}

/** The save held after it got no answer was looked for and is not there: send it again without asking. */
export const forgetUnconfirmedSave = (signature: string | undefined): void => {
  if (signature) pendingSaves.delete(signature);
};

/** Resolves once the re-read a save with no answer started has landed (at once when none runs). */
export const unconfirmedRecheckSettled = (): Promise<void> => checking ?? Promise.resolve();

/** What a save with no answer is held under, for `forgetUnconfirmedSave` once its record was looked for. */
export const unconfirmedSaveSignature = (err: unknown): string | undefined =>
  err instanceof AxiosError ? (err.config as SaveConfig | undefined)?.saveSignature : undefined;

/** Whether `err` is a save that got no answer (worded "Couldn't confirm the save"). */
export const isUnconfirmedSave = (err: unknown): boolean => err instanceof AxiosError && !!(err as SaveError).saveUnconfirmed;

/** For tests: forget every held save and the re-read clock. */
export function resetUnconfirmedSaves(): void {
  pendingSaves.clear();
  checking = null;
  checkedAt = 0;
}

// Bootstrap from localStorage synchronously so the first request after a hard refresh
// already has the token — the Zustand store rehydrates in a microtask, by which point
// we may already have fired initial queries.
try {
  const persisted = localStorage.getItem(LS_KEYS.auth);
  if (persisted) {
    const parsed = JSON.parse(persisted) as { state?: { token?: string } };
    if (parsed.state?.token) ctx.token = parsed.state.token;
  }
} catch {
  /* ignore */
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.VITE_API_URL,
  timeout: 20_000,
  headers: { "Content-Type": "application/json" },
});

/**
 * The dashboard knows warehouses and factories. GET /branches lists them only
 * when asked, so POS builds and dashboards released before them never see one;
 * every read here asks (an explicit `include_warehouses`, `include_factories` or
 * `kind` still wins). Selling pages then filter with `isSelling`.
 */
export function askForWarehouses(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  if ((config.method ?? "get").toLowerCase() === "get" && config.url === "/branches") {
    config.params = { include_warehouses: true, include_factories: true, ...config.params };
  }
  return config;
}

/**
 * A customer's phone proof (the 90-day `device_token` from `/public/otp/verify`)
 * never rides in a URL: URLs land in every proxy's access log. A read that would
 * carry it as a query parameter sends it in the `X-Phone-Token` header instead
 * (sweep AUTH-U4); the server reads the header first, and the query parameter
 * only from pages cached before this.
 */
export function phoneTokenInHeader(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  const params = config.params as Record<string, unknown> | undefined;
  if ((config.method ?? "get").toLowerCase() !== "get" || !params || !("device_token" in params)) return config;
  const { device_token: token, ...rest } = params;
  if (typeof token === "string" && token) config.headers.set("X-Phone-Token", token);
  config.params = rest;
  return config;
}

/**
 * The headers that say who is asking and for which scope: the token, the org and
 * the page's branch (none for "all branches": the server then answers for every
 * branch the caller works at). Every request carries them, the streamed ones too
 * (`stream-auth.ts`), from this one place.
 */
export function scopeHeaders(): Record<string, string> {
  const h: Record<string, string> = {};
  if (ctx.token) h.Authorization = `Bearer ${ctx.token}`;
  if (ctx.orgId) h["X-Org-Id"] = ctx.orgId;
  if (ctx.branchId) h["X-Branch-Id"] = ctx.branchId;
  return h;
}

/** "Every branch I may see" on the wire (the server reads the nil id that way). */
export const NIL_BRANCH_ID = "00000000-0000-0000-0000-000000000000";

/**
 * The scope bar's branch, said outright for a body: the selected branch id, or
 * the nil id for "All branches" (sweep FDASH-F1; the header is still sent).
 */
export function explicitBranchId(): string {
  return ctx.branchId ?? NIL_BRANCH_ID;
}

/** POST bodies that carry the scope themselves (the metrics query and Basira's chat). */
const SCOPED_BODY_POSTS = ["/metrics/query", "/ai/chat", "/ai/chat/stream"];

/** Put the explicit scope in those bodies unless the caller already named one. */
export function branchInBody(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  const path = (config.url ?? "").split("?")[0]!;
  if ((config.method ?? "get").toLowerCase() !== "post" || !SCOPED_BODY_POSTS.includes(path)) return config;
  const body = config.data as unknown;
  if (body && typeof body === "object" && !Array.isArray(body) && !("branch_id" in body)) {
    config.data = { ...(body as Record<string, unknown>), branch_id: explicitBranchId() };
  }
  return config;
}

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  askForWarehouses(config);
  branchInBody(config);
  phoneTokenInHeader(config);
  for (const [k, v] of Object.entries(scopeHeaders())) config.headers.set(k, v);
  const sig = saveSignature(config);
  (config as SaveConfig).saveSignature = sig;
  if (sig && pendingSaves.has(sig)) {
    // The same save got no answer a moment ago: wait for the re-read, then ask once.
    await (checking ?? Promise.resolve());
    if (pendingSaves.delete(sig)) throw new AxiosError("This may already be saved", SAVE_MAYBE_SAVED, config);
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => {
    const sig = (res.config as SaveConfig).saveSignature;
    if (sig) pendingSaves.delete(sig);
    return res;
  },
  (err) => {
    // A save with no answer (not a refusal, not a cancel, not the hold above).
    if (err instanceof AxiosError && !err.response && err.code !== SAVE_MAYBE_SAVED && !axios.isCancel(err) && confirmable(err.config)) {
      (err as SaveError).saveUnconfirmed = true;
      const sig = (err.config as SaveConfig | undefined)?.saveSignature;
      if (sig) pendingSaves.add(sig);
      void recheckAfterUnconfirmedSave();
    }
    // The ERROR FUNNEL. Every API failure in this app passes through here on
    // its way to `getErrorMessage` and a toast, so this is the one place that
    // can see them all — and until now none of them were reported anywhere.
    // `reportApiError` decides what is worth an issue (5xx and unreachable, not
    // ordinary 4xx); it is deliberately called before the 401 branch so an
    // early return can never skip it.
    reportApiError(err);

    if (err?.response?.status === 401) {
      // Only treat a 401 as DASHBOARD session-expiry when this request actually
      // carried our Bearer token AND targeted an authenticated endpoint. Without
      // this guard, a 401 from the public customer flow — e.g. a bad/absent guest
      // `device_token` on /order's history/locations calls, or any tokenless
      // request — would purge a valid session, clear the cache, and bounce the
      // user to the dashboard /login. Legitimately expired tokens are still sent
      // WITH the header on authenticated endpoints, so they still sign out.
      const h = err.config?.headers as { has?: (k: string) => boolean; Authorization?: unknown } | undefined;
      const sentAuth = !!(h && (typeof h.has === "function" ? h.has("Authorization") : h.Authorization));
      const isPublic = String(err.config?.url ?? "").includes("/public/");
      if (sentAuth && !isPublic) {
        // Delegate: the auth store wires itself as the handler, so it can purge
        // its own state, reset the token ambient, and redirect.
        ctx.onUnauthorized?.();
      }
    }
    return Promise.reject(err);
  },
);
