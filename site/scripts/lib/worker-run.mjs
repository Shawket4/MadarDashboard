// Runs the built service worker (dist/sw.js) outside a browser, in a stand-in worker scope:
// an in-memory cache, and a "network" that reads dist/ (and can be switched off). For
// `npm run verify`: the worker must evaluate, install, unpack its archive, and answer a page,
// an image at any width, a folder without its slash and, offline, an unknown address. It is
// not a browser: registration, scope and the cache's real limits are the walk's to check.
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { webcrypto } from "node:crypto";

export async function runWorker(dist, origin = "https://get.madar-pos.cloud") {
  const listeners = {};
  const stores = new Map(); // cache name → Map(path → Response)
  let online = true;
  const asked = [];
  const cacheOf = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const map = stores.get(name);
    const key = (k) => (typeof k === "string" ? k : new URL(k.url).pathname);
    return { match: async (k) => map.get(key(k))?.clone(), put: async (k, res) => void map.set(key(k), res) };
  };
  // A worker resolves a relative redirect against its own address; Node has no such base.
  class ScopedResponse extends Response {
    static redirect(url, status) {
      return Response.redirect(new URL(url, origin).href, status);
    }
  }
  const scope = {
    URL, Response: ScopedResponse, Request, Headers, TextDecoder, TextEncoder, Uint8Array, ArrayBuffer, DataView, Promise, Set, Map, Array, Object, JSON, Math, Error, console, setTimeout, clearTimeout,
    crypto: webcrypto,
    caches: { open: async (name) => cacheOf(name), keys: async () => [...stores.keys()], delete: async (name) => stores.delete(name) },
    fetch: async (input) => {
      const pathname = new URL(typeof input === "string" ? input : input.url, origin).pathname;
      asked.push(pathname);
      if (!online) throw new TypeError("offline");
      const body = await readFile(path.join(dist, pathname.endsWith("/") ? `${pathname}index.html` : pathname)).catch(() => null);
      return body ? new Response(body, { status: 200 }) : new Response("not found", { status: 404 });
    },
  };
  scope.self = { addEventListener: (type, fn) => void (listeners[type] = fn), location: { origin }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  vm.runInNewContext(await readFile(path.join(dist, "sw.js"), "utf8"), scope, { filename: "sw.js" });

  /** Dispatches a lifecycle event and waits for what it asked to wait for. */
  const lifecycle = async (type, data) => {
    const waits = [];
    listeners[type]?.({ data, waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
  };
  /** What the worker answers a GET with: a Response, or null when it leaves it to the browser. */
  const get = async (pathname, mode = "navigate") => {
    /** @type {Response | Promise<Response> | null} respondWith takes a Response or a promise of one. */
    let answer = null;
    const waits = [];
    listeners.fetch?.({ request: new Request(origin + pathname), respondWith: (r) => void (answer = r), waitUntil: (p) => waits.push(p) });
    // The stand-in Request has no `mode`: the worker reads it from the event's request.
    if (answer === null && mode === "navigate") {
      const request = { method: "GET", url: origin + pathname, mode };
      listeners.fetch?.({ request, respondWith: (r) => void (answer = r), waitUntil: (p) => waits.push(p) });
    }
    // `answer` is only assigned in the respondWith callbacks above, which TypeScript's narrowing cannot see.
    const settled = /** @type {Response | Promise<Response> | null} */ (answer);
    return settled ? await settled : null;
  };
  return { listeners: Object.keys(listeners), lifecycle, get, asked, stores, offline: () => void (online = false) };
}
