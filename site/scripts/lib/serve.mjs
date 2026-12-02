// A static server for the built site, for the checks (verify.mjs, walk.mjs) and for curl.
// Two behaviours:
//   "open"   a folder serves its index.html; anything missing is the 404 page.
//   "nginx"  the get vhost on the VPS (deploy/nginx/get.madar-pos.cloud): / is get.html, the
//            short addresses and folder forms redirect, Accept: text/markdown gets Markdown.
// The routing itself is route() in src/lib/routes.ts: a pure function of the path, the
// Accept header and what exists on disk, so it is unit-tested without a server.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { route } from "../../src/lib/routes.ts";

const TYPES = {
  ".md": "text/markdown; charset=utf-8", ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png",
  ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".tar": "application/x-tar",
};

/**
 * Serves `dist`. Returns the base URL, every path asked for (`seen`), `down()` (drops every
 * connection from then on, as if the network were gone) and `close()`.
 */
export async function serve(dist, mode = "open", port = 0) {
  const seen = [];
  let gone = false;
  const kind = (file) => stat(path.join(dist, file)).then((s) => (s.isDirectory() ? "dir" : "file"), () => null);
  const server = createServer(async (req, res) => {
    if (gone) return void req.socket.destroy();
    const url = new URL(req.url ?? "/", "http://x");
    const pathname = decodeURIComponent(url.pathname);
    seen.push(pathname);
    const answer = await route({ pathname, search: url.search, accept: req.headers.accept ?? "", mode }, kind);
    if (answer.redirect) {
      res.writeHead(301, { location: answer.redirect });
      return void res.end();
    }
    const body = await readFile(path.join(dist, answer.file)).catch(() => null);
    if (body === null) {
      res.writeHead(404, { "content-type": "text/plain" });
      return void res.end("not found");
    }
    res.writeHead(answer.status, { "content-type": TYPES[path.extname(answer.file)] ?? "application/octet-stream", ...(answer.vary ? { vary: "Accept" } : {}) });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(port, resolve));
  return {
    base: `http://localhost:${server.address().port}`,
    seen,
    down: () => void (gone = true),
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
