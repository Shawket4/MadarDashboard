import { describe, expect, it } from "vitest";
import { PAGES, LANGS, PAGE_URLS, TOP_FOLDERS, pageHref, pageOf, langsOf, isEnglishOnly, otherLang, switchHref, alternates, dirOf, pageFile, navPages, footerPages, type PageKey } from "@/lib/pages";

describe("the page registry", () => {
  it("lists every page once", () => {
    const keys = PAGES.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(["home", "features", "pricing", "free", "faq", "about", "contact", "developers", "rewards"]);
  });

  it("keeps every address the site has ever had", () => {
    expect(PAGE_URLS.map((u) => u.href)).toEqual([
      "/en/", "/ar/", "/en/features/", "/ar/features/", "/en/pricing/", "/ar/pricing/", "/free/en/", "/free/ar/",
      "/en/faq/", "/ar/faq/", "/en/about/", "/ar/about/", "/en/contact/", "/ar/contact/", "/en/developers/",
      "/en/rewards/", "/ar/rewards/",
    ]);
  });

  it("writes a page's address by language, the language last for the Free page", () => {
    expect(pageHref("en", "home")).toBe("/en/");
    expect(pageHref("ar", "pricing")).toBe("/ar/pricing/");
    expect(pageHref("ar", "free")).toBe("/free/ar/");
    expect(pageHref("en", "features", "loyalty")).toBe("/en/features/#loyalty");
  });

  it("ends every address with a slash", () => {
    for (const u of PAGE_URLS) expect(u.href.endsWith("/")).toBe(true);
  });

  it("throws on a page that is not registered", () => {
    expect(() => pageOf("nope" as PageKey)).toThrow(/no page "nope"/);
  });

  it("knows which languages a page is written in", () => {
    expect(langsOf("home")).toEqual(LANGS);
    expect(langsOf("developers")).toEqual(["en"]);
    expect(isEnglishOnly("developers")).toBe(true);
    expect(isEnglishOnly("pricing")).toBe(false);
    expect(isEnglishOnly("notFound")).toBe(false);
  });

  it("switches language to the same page, or to the other language's home when there is none", () => {
    expect(otherLang("en")).toBe("ar");
    expect(otherLang("ar")).toBe("en");
    expect(switchHref("en", "pricing")).toBe("/ar/pricing/");
    expect(switchHref("ar", "free")).toBe("/free/en/");
    expect(switchHref("en", "developers")).toBe("/ar/");
    expect(switchHref("en", "notFound")).toBe("/ar/");
  });

  it("gives each page its hreflang set: its languages, then x-default (English)", () => {
    expect(alternates("pricing")).toEqual([
      { hreflang: "en", href: "/en/pricing/" },
      { hreflang: "ar", href: "/ar/pricing/" },
      { hreflang: "x-default", href: "/en/pricing/" },
    ]);
    expect(alternates("developers")).toEqual([
      { hreflang: "en", href: "/en/developers/" },
      { hreflang: "x-default", href: "/en/developers/" },
    ]);
  });

  it("every page's alternates point back at each other (pairs are symmetric)", () => {
    for (const p of PAGES) {
      const set = alternates(p.key).filter((a) => a.hreflang !== "x-default");
      expect(set.map((a) => a.hreflang)).toEqual([...langsOf(p.key)]);
      for (const a of set) expect(PAGE_URLS.some((u) => u.href === a.href && u.key === p.key)).toBe(true);
    }
  });

  it("names the top-level folders the build makes", () => {
    expect(TOP_FOLDERS).toEqual(["en", "ar", "free"]);
  });

  it("reads right to left in Arabic only", () => {
    expect(dirOf("ar")).toBe("rtl");
    expect(dirOf("en")).toBe("ltr");
  });

  it("knows where a page's file is", () => {
    expect(pageFile(pageOf("home"))).toBe("pages/[lang]/index.astro");
    expect(pageFile(pageOf("pricing"))).toBe("pages/[lang]/pricing.astro");
    expect(pageFile(pageOf("free"))).toBe("pages/free/[lang].astro");
  });

  it("lists the header's and the footer's pages in the registry's order", () => {
    expect(navPages().map((p) => p.key)).toEqual(["features", "pricing", "free", "faq", "about"]);
    expect(footerPages().map((p) => p.key)).toEqual(["features", "pricing", "free", "faq", "about", "contact", "developers", "rewards"]);
  });
});
