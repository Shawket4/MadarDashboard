import { describe, expect, it } from "vitest";
import { route } from "@/lib/routes";

const disk: Record<string, "file" | "dir"> = {
  "": "dir", "index.html": "file", "get.html": "file", "index.md": "file", "404.html": "file", "404.md": "file", "llms.txt": "file",
  en: "dir", "en/index.html": "file", "en/index.md": "file", "en/pricing": "dir", "en/pricing/index.html": "file", "en/pricing/index.md": "file",
  ar: "dir", "ar/about": "dir", "ar/about/index.html": "file", free: "dir", "free/index.html": "file", "free/en": "dir", "free/en/index.html": "file",
  assets: "dir", "assets/a.js": "file",
};
const kind = async (file: string) => disk[file.replace(/^\/+|\/+$/g, "")] ?? null;
const nginx = (pathname: string, accept = "text/html", search = "") => route({ pathname, search, accept, mode: "nginx" }, kind);
const open = (pathname: string) => route({ pathname, mode: "open" }, kind);

describe("the get vhost's routing", () => {
  it("serves the root page as get.html, or its Markdown when asked", async () => {
    expect(await nginx("/")).toEqual({ status: 200, file: "get.html", vary: true });
    expect(await nginx("/", "text/markdown, text/html;q=0.9")).toEqual({ status: 200, file: "index.md", vary: true });
  });
  it("serves a folder's page, or its Markdown when asked", async () => {
    expect(await nginx("/en/pricing/")).toEqual({ status: 200, file: "en/pricing/index.html", vary: true });
    expect(await nginx("/en/pricing/", "text/markdown")).toEqual({ status: 200, file: "en/pricing/index.md", vary: true });
    expect(await nginx("/ar/about/", "text/markdown")).toEqual({ status: 200, file: "ar/about/index.html", vary: true });
  });
  it("sends the other spellings of a folder to the folder", async () => {
    expect(await nginx("/en/pricing")).toEqual({ redirect: "/en/pricing/" });
    expect(await nginx("/en/pricing/index.html")).toEqual({ redirect: "/en/pricing/" });
    expect(await nginx("/en/pricing.html")).toEqual({ redirect: "/en/pricing/" });
    expect(await nginx("/en/pricing", "text/html", "?utm_source=x")).toEqual({ redirect: "/en/pricing/?utm_source=x" });
  });
  it("sends the short addresses to their pages", async () => {
    expect(await nginx("/pricing")).toEqual({ redirect: "/en/pricing/" });
    expect(await nginx("/faq/")).toEqual({ redirect: "/en/faq/" });
    expect(await nginx("/features", "text/html", "?a=1")).toEqual({ redirect: "/en/features/?a=1" });
    expect(await nginx("/privacy")).toEqual({ redirect: "https://legal.madar-pos.cloud/privacy-policy.html" });
    expect(await nginx("/terms/")).toEqual({ redirect: "https://legal.madar-pos.cloud/terms-of-service.html" });
    for (const p of ["/docs", "/api/", "/developers"]) expect(await nginx(p)).toEqual({ redirect: "/en/developers/" });
    expect(await nginx("/openapi.json")).toEqual({ redirect: "https://api.madar-pos.cloud/openapi.json" });
    expect(await nginx("/.well-known/mcp/server-card.json")).toEqual({ redirect: "https://api.madar-pos.cloud/.well-known/mcp/server-card.json" });
  });
  it("sends the Free page's old addresses to the new ones", async () => {
    expect(await nginx("/en/free")).toEqual({ redirect: "/free/en/" });
    expect(await nginx("/ar/free/")).toEqual({ redirect: "/free/ar/" });
  });
  it("serves a real file as it is", async () => {
    expect(await nginx("/llms.txt")).toEqual({ status: 200, file: "llms.txt", vary: true });
    expect(await nginx("/get.html")).toEqual({ status: 200, file: "get.html", vary: true });
    expect(await nginx("/assets/a.js")).toEqual({ status: 200, file: "assets/a.js", vary: false });
  });
  it("answers an unknown address with the 404 page, as HTML or Markdown, status 404", async () => {
    expect(await nginx("/no-such-page")).toEqual({ status: 404, file: "404.html", vary: true });
    expect(await nginx("/en/no-such-page/")).toEqual({ status: 404, file: "404.html", vary: true });
    expect(await nginx("/no-such-page.html")).toEqual({ status: 404, file: "404.html", vary: true });
    expect(await nginx("/no-such-page", "text/markdown")).toEqual({ status: 404, file: "404.md", vary: true });
  });
  it("never leaves the site's folder", async () => {
    expect(await nginx("/../etc/passwd")).toEqual({ status: 404, file: "404.html", vary: true });
    expect(await nginx("/en/../../x")).toEqual({ status: 404, file: "404.html", vary: true });
  });
});

describe("a plain folder server", () => {
  it("opens folders and has no redirects", async () => {
    expect(await open("/")).toEqual({ status: 200, file: "index.html", vary: false });
    expect(await open("/en/pricing/")).toEqual({ status: 200, file: "en/pricing/index.html", vary: false });
    expect(await open("/en/pricing")).toEqual({ status: 200, file: "en/pricing/index.html", vary: false });
    expect(await open("/nope/")).toEqual({ status: 404, file: "404.html", vary: false });
  });
});
