/// <reference lib="webworker" />
// The site from one archive (site/README.md, "The archive"). Once a visitor's first page has
// loaded, this worker fetches every file a visit needs as one tar (assets/pack.<hash>.tar),
// unpacks it into the browser's cache and from then on answers the site's requests from
// there: pages, scripts, styles, fonts and images, online or off.
//  - Until the archive has landed, a file that is in it waits up to 3 s for it, then comes
//    on its own: a slow connection never leaves an image empty.
//  - A release ships a new archive under a new name, and this file names it. The browser
//    notices on a later page; the new worker unpacks the new archive while the old one
//    keeps serving, then takes over. A page never mixes two releases.
//  - Anything else (another site, the share images, the sitemap) goes to the network.
// What is in the archive and which file answers a request are the build's own rules
// (src/lib/pack.ts) and its tar (src/lib/tar.ts): integrations/pack.mjs bundles them in
// here and puts PACK, what this release's archive holds, in front.
import { resolveInPack, contentType, type PackManifest } from "../src/lib/pack.ts";
import { untar } from "../src/lib/tar.ts";

declare const PACK: PackManifest;
/** The page's own headers, the CSP included (deploy/nginx/madar-csp-public.conf): filled in by the build. */
declare const PAGE_HEADERS: Record<string, string>;

const worker = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `madar-pack-${PACK.version}`;
/** Written last: this version's archive is all there. */
const DONE = "/__madar-pack";
/** How long a file waits for the archive before it comes on its own. */
const WAIT = 3000;
const FILES = new Set(PACK.files);

/** Whether this version's archive is all in: read once when the worker starts. */
let unpacked: Promise<boolean> = caches.open(CACHE).then((cache) => cache.match(DONE)).then(Boolean, () => false);
let unpacking: Promise<void> | null = null;

/** Fetches and unpacks the archive, once: later calls share the work. A failure leaves nothing behind. */
function unpack(): Promise<void> {
  unpacking ??= (async () => {
    if (await unpacked) return;
    const res = await fetch(PACK.url);
    if (!res.ok) throw new Error(`archive: HTTP ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    // Its name is its content hash: anything else (a cut-off or damaged download) is no use.
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
    if (!hash.startsWith(PACK.version)) throw new Error("archive: damaged");
    const files = untar(bytes);
    if (files.length !== PACK.count) throw new Error(`archive: ${files.length} of ${PACK.count} files`);
    const cache = await caches.open(CACHE);
    await Promise.all(files.map((file) => store(cache, file.name, file.body)));
    await cache.put(DONE, new Response(PACK.version));
    unpacked = Promise.resolve(true);
  })().catch(async (error: unknown) => {
    unpacking = null;
    await caches.delete(CACHE);
    throw error;
  });
  return unpacking;
}

/** One file into the cache, under the address the site asks for it by. */
function store(cache: Cache, name: string, body: Uint8Array) {
  const type = contentType(name);
  const page = name === "index.html" || name.endsWith("/index.html");
  const path = `/${page ? name.slice(0, -"index.html".length) : name}`;
  // A page answered from the archive never touches nginx, so it carries nginx's headers itself.
  const headers: Record<string, string> = type.startsWith("text/html") ? { "content-type": type, ...PAGE_HEADERS } : { "content-type": type, "x-content-type-options": "nosniff" };
  return cache.put(path, new Response(body as BodyInit, { headers }));
}

async function fromPack(key: string) {
  if (!(await unpacked)) return undefined;
  return (await caches.open(CACHE)).match(key);
}

/** A file the archive holds: from the archive, or, before it has landed, after up to 3 s on its own. */
async function answer(event: FetchEvent, key: string): Promise<Response> {
  const ready = await fromPack(key);
  if (ready) return ready;
  const pack = unpack();
  event.waitUntil(pack.catch(() => undefined));
  const landed = await Promise.race([pack.then(() => true, () => false), new Promise<boolean>((resolve) => setTimeout(() => resolve(false), WAIT))]);
  return (landed && (await fromPack(key))) || fetch(event.request);
}

/** Offline, an address the site does not have gets its 404 page. */
async function notFound() {
  const page = await fromPack("/404.html");
  return page ? new Response(page.body, { status: 404, headers: page.headers }) : Response.error();
}

worker.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== worker.location.origin) return;
  const key = resolveInPack(url.pathname, FILES, PACK.shots);
  if (key) return event.respondWith(answer(event, key));
  if (request.mode !== "navigate") return;
  // A folder address without its slash: the site's addresses always end in one.
  if (FILES.has(`${url.pathname}/`)) return event.respondWith(Response.redirect(`${url.pathname}/${url.search}`, 301));
  event.respondWith(fetch(request).catch(notFound));
});

worker.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      // A release after the first: unpack its archive before taking over, while the version
      // in place keeps serving. A first visit takes over at once and the archive follows.
      const earlier = (await caches.keys()).some((key) => key.startsWith("madar-pack-") && key !== CACHE);
      if (earlier) await unpack();
      await worker.skipWaiting();
    })(),
  );
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith("madar-pack-") && key !== CACHE) await caches.delete(key);
      await worker.clients.claim();
    })(),
  );
});

// The page asks once it has loaded (src/scripts/offline.ts). The download runs inside this
// event, which keeps the worker alive until it is done.
worker.addEventListener("message", (event) => {
  if (event.data === "unpack") event.waitUntil(unpack().catch(() => undefined));
});
