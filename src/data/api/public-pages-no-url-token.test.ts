// Sweep AUTH-U4, client side (Release C.1): the customer pages on the shop hosts
// (ordering, reservations, loyalty, rewards) make every API call through
// `apiClient`, so no phone proof rides in a URL (a URL lands in every proxy's
// access log). The server still reads the old query parameter for cached tabs.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import axios, { type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { guestOrderHistory, guestPastLocations, orderNowContext } from "@/data/api/generated/api";

import { apiClient } from "./client";

const original = apiClient.defaults.adapter;
let seen: InternalAxiosRequestConfig[] = [];

beforeEach(() => {
  seen = [];
  const adapter: AxiosAdapter = async (config) => {
    seen.push(config);
    return { data: [], status: 200, statusText: "OK", headers: {}, config };
  };
  apiClient.defaults.adapter = adapter;
});
afterEach(() => {
  apiClient.defaults.adapter = original;
});

const urlOf = (c: InternalAxiosRequestConfig) => axios.getUri(c);

describe("the customer pages' reads carry the phone proof in a header", () => {
  it("order history", async () => {
    await guestOrderHistory({ phone: "201000000001", org_id: "o1", device_token: "tok-1" });
    expect(urlOf(seen[0]!)).not.toContain("device_token");
    expect(urlOf(seen[0]!)).not.toContain("tok-1");
    expect(seen[0]!.headers.get("X-Phone-Token")).toBe("tok-1");
  });

  it("saved locations", async () => {
    await guestPastLocations({ phone: "201000000001", org_id: "o1", device_token: "tok-2" });
    expect(urlOf(seen[0]!)).not.toContain("tok-2");
    expect(seen[0]!.headers.get("X-Phone-Token")).toBe("tok-2");
  });

  it("the order-now link's unlock", async () => {
    await orderNowContext("M1", { device_token: "tok-3" });
    expect(urlOf(seen[0]!)).toBe(`${apiClient.defaults.baseURL ?? ""}/public/order-now/M1`);
    expect(seen[0]!.headers.get("X-Phone-Token")).toBe("tok-3");
  });

  it("no token: nothing in the URL and no header", async () => {
    await orderNowContext("M1");
    expect(urlOf(seen[0]!)).not.toContain("device_token");
    expect(seen[0]!.headers.has("X-Phone-Token")).toBe(false);
  });
});

// ── The class: nothing on the public pages can bypass apiClient ─────────────

const root = join(__dirname, "..", "..");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "generated" ? [] : walk(p);
    return /\.(ts|tsx)$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });

const PUBLIC_DIRS = [
  "features/public-ordering",
  "features/order-tracking",
  "features/loyalty/public",
  "features/reservations",
  "features/public-shell",
  "features/links/public",
  "features/menu-display",
  "order",
  "loyalty",
  "reservations",
  "rewards-app",
];

describe("public page sources", () => {
  const files = PUBLIC_DIRS.flatMap((d) => walk(join(root, d)));

  it("scans something", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it("no hand-built URL carries a token in the query", () => {
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      expect(text, relative(root, f)).not.toMatch(/[?&]device_token=/);
      expect(text, relative(root, f)).not.toMatch(/[?&](contact_|new_phone_)?device_token\b.*encodeURIComponent/);
    }
  });

  it("no raw network call: apiClient (the generated hooks) is the only way out", () => {
    // `preparePass` is the one deliberate fetch: the pkpass the server built for
    // a card whose token is in the PATH, read ahead of the navigation that hands
    // it to Safari. It carries no phone proof.
    const allowed = new Set(["features/loyalty/public/prepare-pass.ts"]);
    for (const f of files) {
      const rel = relative(root, f);
      if (allowed.has(rel)) continue;
      const text = readFileSync(f, "utf8");
      expect(text, rel).not.toMatch(/\bnew EventSource\(/);
      expect(text, rel).not.toMatch(/\baxios\.(create|get|post|put|patch|delete)\(/);
      expect(text, rel).not.toMatch(/\bXMLHttpRequest\b/);
      expect(text, rel).not.toMatch(/\bsendBeacon\(/);
      expect(text, rel).not.toMatch(/(^|[^.\w])fetch\(/m);
    }
  });

  it("the generated hooks reach the interceptors: the one transport imports apiClient", () => {
    const text = readFileSync(join(root, "data/api/custom-instance.ts"), "utf8");
    expect(text).toMatch(/from ['"]\.\/client['"]/);
  });
});
