/**
 * How the get vhost answers an address (deploy/nginx/get.madar-pos.cloud), as one pure
 * function, so the checks can serve the built site the way the VPS does without nginx
 * (scripts/lib/serve.mjs) and the rules themselves are unit-tested. Change the vhost and
 * this together. `kind` says what is at a path under dist/: a file, a folder or nothing.
 */
const LEGAL = "https://legal.madar-pos.cloud";
const API = "https://api.madar-pos.cloud";

/** The short addresses and where they lead. */
export const ALIASES: Readonly<Record<string, string>> = {
  pricing: "/en/pricing/",
  features: "/en/features/",
  faq: "/en/faq/",
  about: "/en/about/",
  contact: "/en/contact/",
  docs: "/en/developers/",
  api: "/en/developers/",
  developers: "/en/developers/",
  privacy: `${LEGAL}/privacy-policy.html`,
  terms: `${LEGAL}/terms-of-service.html`,
};
export const API_SPEC = `${API}/openapi.json`;
export const MCP_CARD = `${API}/.well-known/mcp/server-card.json`;

export interface RouteRequest {
  pathname: string;
  search?: string;
  accept?: string;
  /** "nginx": the vhost. "open": a plain folder server (index.html for a folder, no redirects). */
  mode: "open" | "nginx";
}
export type RouteAnswer = { redirect: string } | { status: number; file: string; vary: boolean };
type Kind = (file: string) => Promise<"file" | "dir" | null>;

export async function route(req: RouteRequest, kind: Kind): Promise<RouteAnswer> {
  const { pathname, search = "", accept = "", mode } = req;
  const nginx = mode === "nginx";
  const md = nginx && /text\/markdown/i.test(accept);
  const vary = nginx && !pathname.startsWith("/assets/");
  const missing = { status: 404, file: md ? "404.md" : "404.html", vary };
  // Nothing outside the site's folder, however the path is spelled.
  if (pathname.split("/").includes("..")) return missing;
  const rel = pathname.replace(/^\/+/, "");
  const here = (to: string) => ({ redirect: to.startsWith("/") ? to + search : to });
  const ok = (file: string) => ({ status: 200, file, vary });

  if (!nginx) {
    const what = await kind(rel);
    if (what === "file") return ok(rel);
    if (what === "dir" && (await kind(`${rel.replace(/\/$/, "")}/index.html`.replace(/^\//, ""))) === "file") return ok(`${rel.replace(/\/$/, "")}/index.html`.replace(/^\//, ""));
    return missing;
  }

  const alias = ALIASES[/^\/([a-z]+)\/?$/.exec(pathname)?.[1] ?? ""];
  if (alias) return here(alias);
  const oldFree = /^\/(en|ar)\/free\/?$/.exec(pathname);
  if (oldFree) return here(`/free/${oldFree[1]}/`);
  if (pathname === "/openapi.json") return here(API_SPEC);
  if (pathname === "/.well-known/mcp/server-card.json") return here(MCP_CARD);
  if (pathname.endsWith("/index.html")) return here(pathname.slice(0, -"index.html".length));
  const html = /^(\/.+)\.html$/.exec(pathname)?.[1];
  if (html && (await kind(html.slice(1))) === "dir") return here(`${html}/`);
  if (pathname === "/") return ok(md && (await kind("index.md")) === "file" ? "index.md" : "get.html");

  const what = await kind(rel);
  if (what === "dir" && !pathname.endsWith("/")) return here(`${pathname}/`);
  if (what === "file") return ok(rel);
  if (what === "dir") {
    if (md && (await kind(`${rel}index.md`)) === "file") return ok(`${rel}index.md`);
    if ((await kind(`${rel}index.html`)) === "file") return ok(`${rel}index.html`);
  }
  return missing;
}
