/**
 * A streamed request (Basira's answer, the branch's live events) is scoped like
 * every other request: the same token, org and branch the axios interceptor
 * sends. The headers were read from the auth store's persisted entry, which
 * never held the org or the branch, so Basira answered for EVERY branch while
 * the owner had one selected (sweep WEB-2).
 */
import { afterEach, describe, expect, it } from "vitest";

import type { UserPublic } from "@/data/api/generated/models";
import { useAppStore } from "@/data/stores/app.store";
import { useAuthStore } from "@/data/stores/auth.store";

import { authHeaders } from "./stream-auth";

const user = (over: Partial<UserPublic>): UserPublic =>
  ({ id: "u-1", name: "Test Owner", email: "owner@example.test", role: "org_admin", org_id: "org-1", branch_id: null, ...over }) as UserPublic;

afterEach(() => {
  useAuthStore.getState().signOut();
  useAppStore.getState().setSelectedBranch(null);
});

describe("authHeaders", () => {
  it("carries the token, the org and the SELECTED branch, as a non-streamed request does", () => {
    useAuthStore.getState().signIn("tok-1", user({}));
    useAppStore.getState().setSelectedBranch("branch-maadi");
    const h = authHeaders();
    expect(h.Authorization).toBe("Bearer tok-1");
    expect(h["X-Org-Id"]).toBe("org-1");
    expect(h["X-Branch-Id"]).toBe("branch-maadi");
  });

  it("all branches selected: no branch header", () => {
    useAuthStore.getState().signIn("tok-1", user({}));
    useAppStore.getState().setSelectedBranch(null);
    expect(authHeaders()["X-Branch-Id"]).toBeUndefined();
  });

  it("keeps extra headers", () => {
    useAuthStore.getState().signIn("tok-1", user({}));
    expect(authHeaders({ Accept: "text/event-stream" }).Accept).toBe("text/event-stream");
  });
});

/**
 * The class: a `fetch` to the API (it bypasses the axios interceptor) takes its
 * headers from `authHeaders`, so it can never be scoped differently from the
 * rest of the app. Session adoption is the exception: it asks who a cookie or
 * a fresh token belongs to, before there is any scope.
 */
describe("every fetch to the API is scoped like the axios client", () => {
  const SESSION = new Set(["src/data/api/shared-session.ts", "src/data/api/server-session.ts"]);

  it("a file that fetches from VITE_API_URL builds its headers with authHeaders", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join, relative } = await import("node:path");
    const root = join(__dirname, "../../..");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (/(^|\/)(generated|mock)(\/|$)|\.test\.tsx?$/.test(p)) continue;
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(name)) files.push(p);
      }
    };
    walk(join(root, "src"));
    const offenders = files
      .map((p) => ({ file: relative(root, p), src: readFileSync(p, "utf8") }))
      .filter((f) => /\bfetch\(/.test(f.src) && /env\.VITE_API_URL/.test(f.src))
      .filter((f) => !SESSION.has(f.file) && !/\bauthHeaders\(/.test(f.src))
      .map((f) => f.file);
    expect(offenders).toEqual([]);
  });
});
