/**
 * A save that gets no answer (sweep FDASH-W2-11, review B1/S2; the same rule as
 * the Flutter dashboard's OfflineTransport).
 *
 * - A write with no answer (no network, a timeout, a dropped connection after
 *   it was sent) may have been done: it reads "Couldn't confirm the save —
 *   checking…", never "network error", and the open pages are read again.
 * - A POST that READS (a preview, a price check, a report query, a render, a
 *   lookup) is never a save: the plain network error, nothing re-read. Re-reading
 *   the page re-sent a failing preview, which re-read again (the B1 loop).
 * - The same save of an endpoint that takes no client key, sent again before
 *   anyone looked, waits for the re-read and is refused once; the next press goes.
 */
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { READ_POSTS, apiClient, apiContext, forgetUnconfirmedSave, isReadPost, resetUnconfirmedSaves } from "./client";
import { getErrorMessage } from "./errors";

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");

let mode: "down" | "lost" | "ok" = "down";
let sent: InternalAxiosRequestConfig[] = [];
const recheck = vi.fn<() => Promise<unknown>>();

beforeEach(() => {
  resetUnconfirmedSaves();
  mode = "down";
  sent = [];
  recheck.mockReset().mockResolvedValue(undefined);
  apiContext.setOnUnconfirmedSave(() => recheck());
  apiClient.defaults.adapter = async (config) => {
    sent.push(config);
    if (mode === "ok" || (mode === "lost" && sent.length > 1)) {
      return { data: {}, status: 200, statusText: "OK", headers: {}, config };
    }
    throw new AxiosError("Network Error", "ERR_NETWORK", config);
  };
});
afterEach(() => apiContext.setOnUnconfirmedSave(null));

const fail = async (p: Promise<unknown>): Promise<unknown> => p.then(() => null, (e: unknown) => e);
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("a save with no answer", () => {
  it("is worded as not confirmed, and the pages are read again", async () => {
    const e = await fail(apiClient.post("/purchasing/branches/b1/orders", { supplier_id: "s" }));
    expect(getErrorMessage(e)).toBe("Couldn't confirm the save — checking…");
    await flush();
    expect(recheck).toHaveBeenCalledTimes(1);
  });

  it("a timeout says the same", async () => {
    apiClient.defaults.adapter = async (config) => {
      throw new AxiosError("timeout of 20000ms exceeded", "ECONNABORTED", config);
    };
    const e = await fail(apiClient.put("/menu-items/m1/sizes", { sizes: [] }));
    expect(getErrorMessage(e)).toBe("Couldn't confirm the save — checking…");
  });

  it("a read is the plain network error, nothing re-read", async () => {
    for (const p of [
      apiClient.get("/orders"),
      apiClient.post("/menu-items/m1/preview", {}),
      apiClient.post("/metrics/query", { widgets: [] }),
      apiClient.post("/exports/pdf", {}),
      apiClient.post("/loyalty/lookup", {}),
    ]) {
      expect(getErrorMessage(await fail(p))).toBe("Network error — please check your connection.");
    }
    await flush();
    expect(recheck).not.toHaveBeenCalled();
  });

  it("a failing re-read never fires another", async () => {
    recheck.mockImplementation(async () => {
      // What a re-read does: the open pages read again (GETs and POST reads), and fail.
      await fail(apiClient.get("/orders"));
      await fail(apiClient.post("/metrics/query", {}));
      await fail(apiClient.post("/menu-items/m1/preview", {}));
    });
    await fail(apiClient.post("/staff/advances/record", { amount_piastres: 100 }));
    await flush();
    await flush();
    expect(recheck).toHaveBeenCalledTimes(1);
  });

  it("saves failing while one re-read runs share it", async () => {
    let release!: () => void;
    recheck.mockImplementation(() => new Promise<void>((r) => (release = r)));
    await fail(apiClient.post("/a", { n: 1 }));
    await fail(apiClient.post("/b", { n: 2 }));
    await fail(apiClient.patch("/c", { n: 3 }));
    expect(recheck).toHaveBeenCalledTimes(1);
    release();
  });
});

describe("the same save again after no answer", () => {
  it("waits for the re-read, is refused once, and the next press goes", async () => {
    mode = "lost";
    let release!: () => void;
    recheck.mockImplementation(() => new Promise<void>((r) => (release = r)));
    const save = () => apiClient.post("/modifier-groups", { name: "Syrups" });
    await fail(save());
    expect(sent).toHaveLength(1);
    let done = false;
    const again = fail(save()).finally(() => (done = true));
    await flush();
    expect(done).toBe(false);
    release();
    const e = await again;
    expect(getErrorMessage(e)).toBe("This may already be saved. Check the list, then press Save again to save it once more.");
    expect(sent).toHaveLength(1);
    await save();
    expect(sent).toHaveLength(2);
  });

  it("another save, a keyed save or a forgotten one goes straight through", async () => {
    mode = "lost";
    await fail(apiClient.post("/modifier-groups", { name: "Syrups" }));
    await apiClient.post("/modifier-groups", { name: "Hazelnut" });
    mode = "down";
    await fail(apiClient.post("/tills/t1/cash-movements", { amount: 5, client_ref: "k1" }));
    mode = "ok";
    await apiClient.post("/tills/t1/cash-movements", { amount: 5, client_ref: "k1" });
    mode = "down";
    const e = await fail(apiClient.post("/menu-items", { name: "Latte" }));
    forgetUnconfirmedSave((e as { config?: { saveSignature?: string } }).config?.saveSignature);
    mode = "ok";
    await apiClient.post("/menu-items", { name: "Latte" });
  });
});

// The class: every read-shaped POST of the generated client is on the read list.
describe("the read list", () => {
  it("holds every POST whose operation reads by its name", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const src = readFileSync(join(process.cwd(), "src/data/api/generated/api.ts"), "utf8");
    const posts = [...src.matchAll(/url: `([^`]+)`, method: 'POST'/g)].map((m) => m[1].replace(/\$\{[^}]+\}/g, "x1"));
    expect(posts.length).toBeGreaterThan(50);
    const readShaped = /(^|\/)(preview|.*-preview|cart-quote|economics|query|lookup|audience|pull|chat|pdf|search|resolve-branch)(\/|$)/;
    const missing = posts.filter((p) => readShaped.test(p) && !isReadPost("post", p));
    expect(missing).toEqual([]);
    for (const t of READ_POSTS) {
      const asPath = t.replace(/\{[^}]+\}/g, "x1");
      expect(posts, t).toContain(asPath);
    }
  });
});
