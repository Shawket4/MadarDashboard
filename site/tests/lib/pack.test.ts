import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { shotGroup, pickShot, packKind, addressOf, resolveInPack, namedAssets, webpSize, contentType, SHOT_PATTERN } from "@/lib/pack";

const TOP = ["en", "ar", "free"];

describe("what goes in the offline archive", () => {
  it("takes every page, script, style, font and icon, and leaves the rest", () => {
    expect(packKind("index.html", TOP)).toBe("page");
    expect(packKind("404.html", TOP)).toBe("page");
    expect(packKind("en/pricing/index.html", TOP)).toBe("page");
    expect(packKind("free/ar/index.html", TOP)).toBe("page");
    expect(packKind("free/index.html", TOP)).toBe("page");
    expect(packKind("assets/site.abc.css", TOP)).toBe("asset");
    expect(packKind("assets/motion.abc.js", TOP)).toBe("asset");
    expect(packKind("assets/plex.abc.woff2", TOP)).toBe("asset");
    expect(packKind("assets/pos-cart.D5QbIJHW_1KX3nL.webp", TOP)).toBe("image");
    expect(packKind("favicon.svg", TOP)).toBe("icon");
    expect(packKind("icon-512.png", TOP)).toBe("icon");
    expect(packKind("site.webmanifest", TOP)).toBe("icon");
    for (const out of ["get.html", "sitemap.xml", "robots.txt", "llms.txt", "og/en-home.jpg", "en/pricing/index.md", "sw.js", "assets/site.abc.css.br", "assets/pack.123.tar", "assets/plex.abc.woff"]) {
      expect(packKind(out, TOP)).toBeNull();
    }
  });
  it("groups an image's widths by its name and hash", () => {
    expect(shotGroup("/assets/pos-cart.D5QbIJHW_1KX3nL.webp")).toBe("pos-cart.D5QbIJHW");
    expect(shotGroup("/assets/pos-cart.D5QbIJHW.webp")).toBe("pos-cart.D5QbIJHW");
    expect(shotGroup("/assets/site.abc.css")).toBeNull();
    expect(new RegExp(SHOT_PATTERN).exec("/assets/rue-tile.Bx3k_9aZ_Z1a2b3.webp")?.[1]).toBe("rue-tile.Bx3k_9aZ");
  });
  it("keeps one width of each image: enough for a phone if it is tall, for a wide screen if not", () => {
    const wide = [360, 720, 1280, 1600, 2000].map((width) => ({ name: `w${width}`, width, height: Math.round(width / 1.4) }));
    expect(pickShot(wide).name).toBe("w1280");
    const tall = [360, 540, 720, 960].map((width) => ({ name: `t${width}`, width, height: width * 2 }));
    expect(pickShot(tall).name).toBe("t720");
    const small = [96, 192].map((width) => ({ name: `s${width}`, width, height: width }));
    expect(pickShot(small).name).toBe("s192");
    expect(pickShot([...wide].reverse()).name).toBe("w1280");
  });
  it("answers a page by its folder address", () => {
    expect(addressOf("index.html")).toBe("/");
    expect(addressOf("en/pricing/index.html")).toBe("/en/pricing/");
    expect(addressOf("404.html")).toBe("/404.html");
    expect(addressOf("assets/a.js")).toBe("/assets/a.js");
  });
  it("finds what answers a request: the file, a page's index.html, any width of an image", () => {
    const files = new Set(["/", "/en/pricing/", "/assets/a.js", "/assets/pos-cart.D5QbIJHW_w1280.webp"]);
    const shots = { "pos-cart.D5QbIJHW": "/assets/pos-cart.D5QbIJHW_w1280.webp" };
    expect(resolveInPack("/en/pricing/", files, shots)).toBe("/en/pricing/");
    expect(resolveInPack("/en/pricing/index.html", files, shots)).toBe("/en/pricing/");
    expect(resolveInPack("/assets/a.js", files, shots)).toBe("/assets/a.js");
    expect(resolveInPack("/assets/pos-cart.D5QbIJHW_w360.webp", files, shots)).toBe("/assets/pos-cart.D5QbIJHW_w1280.webp");
    expect(resolveInPack("/en/nope/", files, shots)).toBeNull();
    expect(resolveInPack("/assets/other.AAAAAAAA_w360.webp", files, shots)).toBeNull();
    expect(resolveInPack("/sitemap.xml", files, shots)).toBeNull();
  });
  it("lists the assets a page names, srcset included", () => {
    const html = `<link href="/assets/site.css"><script src="/assets/a.js?v=1"></script><img src="/assets/p_1.webp" srcset="/assets/p_1.webp 360w, /assets/p_2.webp 720w"><a href="/en/">x</a><a href="https://x.y/assets/z.js">y</a>`;
    expect(namedAssets(html)).toEqual(["/assets/site.css", "/assets/a.js", "/assets/p_1.webp", "/assets/p_2.webp"]);
  });
  it("reads a WebP's size from its header", () => {
    const asset = (name: string) => readFileSync(fileURLToPath(new URL(`../../src/assets/trusted/${name}`, import.meta.url)));
    expect(webpSize(asset("rue-tile.webp"))).toEqual([512, 512]);
    expect(webpSize(asset("rue-logo.webp"))).toEqual([800, 347]);
    expect(() => webpSize(new Uint8Array(40))).toThrow(/WebP/);
  });
  it("knows the content types it serves", () => {
    expect(contentType("en/index.html")).toBe("text/html; charset=utf-8");
    expect(contentType("assets/a.js")).toBe("text/javascript; charset=utf-8");
    expect(contentType("assets/f.woff2")).toBe("font/woff2");
    expect(contentType("mystery.bin")).toBe("application/octet-stream");
  });
});
