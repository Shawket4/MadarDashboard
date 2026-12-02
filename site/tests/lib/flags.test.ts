import { afterEach, describe, expect, it, vi } from "vitest";
import { parseShowFree, FREE_ENV } from "@/lib/flags";

describe("the Free plan's switch", () => {
  it("is named once", () => {
    expect(FREE_ENV).toBe("PUBLIC_SHOW_FREE");
  });
  it("shows Free when it is not set", () => {
    expect(parseShowFree(undefined)).toBe(true);
    expect(parseShowFree("")).toBe(true);
    expect(parseShowFree("   ")).toBe(true);
  });
  it("reads true and false", () => {
    expect(parseShowFree("true")).toBe(true);
    expect(parseShowFree("false")).toBe(false);
    expect(parseShowFree(" false ")).toBe(false);
  });
  it("fails the build on anything else, rather than guess", () => {
    for (const junk of ["1", "0", "yes", "no", "TRUE", "False", "show", "hide", "off", "null"]) {
      expect(() => parseShowFree(junk), junk).toThrow(/PUBLIC_SHOW_FREE must be "true" or "false"/);
    }
  });
});

describe("what follows from it", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  const load = async (value: string | undefined) => {
    vi.resetModules();
    if (value === undefined) vi.stubEnv("PUBLIC_SHOW_FREE", "");
    else vi.stubEnv("PUBLIC_SHOW_FREE", value);
    return { flags: await import("@/lib/flags"), pages: await import("@/lib/pages") };
  };

  it("shown (and by default): the Free page is a page like any other", async () => {
    for (const value of [undefined, "true"]) {
      const { flags, pages } = await load(value);
      expect(flags.SHOW_FREE).toBe(true);
      expect(flags.whenFree("with", "without")).toBe("with");
      expect(pages.PAGE_URLS.map((u) => u.href)).toContain("/free/en/");
      expect(pages.navPages().map((p) => p.key)).toContain("free");
      expect(pages.TOP_FOLDERS).toEqual(["en", "ar", "free"]);
      expect(pages.isLive("free")).toBe(true);
    }
  });
  it("hidden: no Free page, in the header, the footer, the sitemap's list or the folders", async () => {
    const { flags, pages } = await load("false");
    expect(flags.SHOW_FREE).toBe(false);
    expect(flags.whenFree("with", "without")).toBe("without");
    expect(pages.PAGE_URLS.some((u) => u.key === "free")).toBe(false);
    expect(pages.PAGE_URLS.some((u) => u.href.includes("free"))).toBe(false);
    expect(pages.navPages().map((p) => p.key)).toEqual(["features", "pricing", "faq", "about"]);
    expect(pages.footerPages().some((p) => p.key === "free")).toBe(false);
    expect(pages.TOP_FOLDERS).toEqual(["en", "ar"]);
    expect(pages.isLive("free")).toBe(false);
    expect(pages.isLive("pricing")).toBe(true);
    // The page is still defined: its address can be named (to check nothing links to it).
    expect(pages.pageHref("en", "free")).toBe("/free/en/");
  });
  it("junk stops everything that reads it", async () => {
    await expect(load("maybe")).rejects.toThrow(/PUBLIC_SHOW_FREE/);
  });
});
