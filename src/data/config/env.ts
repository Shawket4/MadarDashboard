import { z } from "zod";

/**
 * Where the API lives: either an absolute origin
 * (`https://api.madar-pos.cloud`) or a ROOT-RELATIVE path (`/api`).
 *
 * The relative form is not a convenience. The two `:shop` bundles are ONE
 * artifact served from EVERY branded shop's hostname, so there is no single
 * origin to bake into them — the shop vhost proxies `/api/` to the backend and
 * the bundle asks its own origin.
 *
 * This used to be `z.string().url()`, which rejects `/api`. The deploy has
 * always passed `/api` for those two builds, so they shipped with an env var
 * that failed validation at boot: the bundle threw before rendering anything,
 * while nginx served it with a perfectly good `200 text/html`. Every check that
 * looked at the response passed. The page was blank.
 *
 * Protocol-relative (`//somewhere.else`) is excluded deliberately — it reads as
 * a path and behaves as a different origin.
 */
const apiBase = z.union([
  z.string().url(),
  z
    .string()
    .regex(/^\/(?!\/)\S*$/, "a root-relative API base looks like /api"),
]);

const envSchema = z.object({
  VITE_API_URL: apiBase.default("http://localhost:8080"),
  VITE_APP_NAME: z.string().default("Madar"),
  /**
   * Where the browser session the dashboard and Rewards by Madar share is kept
   * (`/auth/session`, an HttpOnly cookie): the Rewards host's `/api`
   * (`https://rewards.madar-pos.cloud/api`) in the dashboard's production
   * build. Unset = `VITE_API_URL` (the Rewards app itself, local development).
   */
  VITE_SESSION_URL: apiBase.optional(),
  /** Rewards by Madar's own host. Set, the dashboard's Rewards pages live there. */
  VITE_REWARDS_URL: z.string().url().optional(),
  /** The Madar dashboard, linked from Rewards by Madar. */
  VITE_DASHBOARD_URL: z.string().url().optional(),
});

/**
 * The API the desktop and Android apps (the Tauri shell) call. The web build's
 * base is `/api` on its own host; in the shell the page is the app's own bundle,
 * where `/api` names the app's files, not the server (sweep ADMW-W2-1: nobody
 * could sign in). The backend must allow the shell's origins in CORS.
 */
export const SHELL_API_URL = "https://api.madar-pos.cloud";

/**
 * Whether the page runs in the Tauri shell: its bundle's own origin
 * (`tauri://localhost` on macOS, Linux and iOS; `http(s)://tauri.localhost` on
 * Windows and Android), or the Tauri runtime itself (`tauri dev`).
 */
export function isShellPage(page: { protocol: string; hostname: string }, tauriRuntime: boolean): boolean {
  return tauriRuntime || page.protocol === "tauri:" || page.hostname === "tauri.localhost";
}

/** The base to call: in the shell a root-relative one becomes the API's origin; anything else as it is. */
export function apiBaseFor(configured: string, shell: boolean): string {
  return shell && configured.startsWith("/") ? SHELL_API_URL : configured;
}

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment variables — see console.");
}

const inShell = typeof window !== "undefined" && isShellPage(window.location, "__TAURI_INTERNALS__" in window);

export const env = { ...parsed.data, VITE_API_URL: apiBaseFor(parsed.data.VITE_API_URL, inShell) };

/** The schema, exported so a test can check what the deploy actually passes. */
export const __envSchema = envSchema;
