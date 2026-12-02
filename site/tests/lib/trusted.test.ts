import { describe, expect, it } from "vitest";
import { parseBrand, shopHref, isSlug, isShopAsset, plateFor, brandEndpoint, tileEndpoint, fileStem } from "@/lib/trusted";

const rue = {
  org_id: "685f6bfa-0d44-4a9f-bb3e-50eec96d50c9",
  name: "Rue",
  slug: "rue",
  custom_branding: true,
  logo_url: "https://api.madar-pos.cloud/uploads/logos/99263d58.png",
  logo_is_mark: true,
  card_image_url: "https://api.madar-pos.cloud/uploads/card/6a37b16d.jpg",
  background_color: "#0133B2",
  foreground_color: "#EFF3F4",
  accent_color: "#6C89D2",
};

describe("parseBrand", () => {
  it("reads a shop's public brand as the API answers it", () => {
    expect(parseBrand("rue", rue)).toEqual({
      slug: "rue",
      name: "Rue",
      href: "https://rue.madar-pos.cloud/",
      logoUrl: rue.logo_url,
      coverUrl: rue.card_image_url,
      mark: true,
      colors: { background: "#0133b2", foreground: "#eff3f4", accent: "#6c89d2" },
    });
  });

  it("keeps a shop with no logo, and says so with null (the name is set in type instead)", () => {
    const brand = parseBrand("rue", { ...rue, logo_url: null, card_image_url: null });
    expect(brand.logoUrl).toBeNull();
    expect(brand.coverUrl).toBeNull();
    expect(brand.name).toBe("Rue");
  });

  it("trims the name and refuses an empty one: a name is never invented", () => {
    expect(parseBrand("rue", { ...rue, name: "  Rue " }).name).toBe("Rue");
    expect(() => parseBrand("rue", { ...rue, name: "   " })).toThrow(/name/);
    expect(() => parseBrand("rue", { ...rue, name: undefined })).toThrow(/name/);
  });

  it("refuses an answer for another shop", () => {
    expect(() => parseBrand("drops", rue)).toThrow(/slug/);
  });

  it("refuses something that is not a brand", () => {
    expect(() => parseBrand("rue", null)).toThrow();
    expect(() => parseBrand("rue", { error: "Not found" })).toThrow();
    expect(() => parseBrand("rue", "<html>")).toThrow();
  });

  it("drops an asset address that is not the API's own, over https", () => {
    expect(parseBrand("rue", { ...rue, logo_url: "http://api.madar-pos.cloud/uploads/x.png" }).logoUrl).toBeNull();
    expect(parseBrand("rue", { ...rue, logo_url: "https://evil.example/x.png" }).logoUrl).toBeNull();
    expect(parseBrand("rue", { ...rue, card_image_url: "javascript:alert(1)" }).coverUrl).toBeNull();
  });

  it("refuses a colour that is not #RRGGBB", () => {
    expect(() => parseBrand("rue", { ...rue, background_color: "blue" })).toThrow(/colour/);
    expect(() => parseBrand("rue", { ...rue, accent_color: "#FFF" })).toThrow(/colour/);
  });
});

describe("addresses", () => {
  it("builds a shop's own address from its slug", () => {
    expect(shopHref("sash-coffee")).toBe("https://sash-coffee.madar-pos.cloud/");
  });
  it("names the public endpoints a slug is read from", () => {
    expect(brandEndpoint("rue")).toBe("https://api.madar-pos.cloud/v1/public/orgs/brand?slug=rue");
    expect(tileEndpoint("rue")).toBe("https://api.madar-pos.cloud/v1/public/orgs/favicon?slug=rue&size=512");
  });
  it("accepts one DNS label and nothing else", () => {
    for (const ok of ["rue", "drops", "sash-coffee", "a1"]) expect(isSlug(ok)).toBe(true);
    for (const bad of ["", "Rue", "a.b", "-rue", "rue-", "a/b", "rue?x=1", "a b", "x".repeat(64)]) expect(isSlug(bad)).toBe(false);
  });
  it("only fetches assets from the API host, over https", () => {
    expect(isShopAsset("https://api.madar-pos.cloud/uploads/logos/a.png")).toBe(true);
    expect(isShopAsset("https://api.madar-pos.cloud/assets/x/y.webp?exp=1&sig=2")).toBe(true);
    expect(isShopAsset("https://api.madar-pos.cloud.evil.example/a.png")).toBe(false);
    expect(isShopAsset("http://api.madar-pos.cloud/a.png")).toBe(false);
    expect(isShopAsset("not a url")).toBe(false);
  });
  it("names a shop's files by its slug", () => {
    expect(fileStem("sash-coffee", "logo")).toBe("sash-coffee-logo");
    expect(fileStem("rue", "tile")).toBe("rue-tile");
  });
});

describe("plateFor", () => {
  it("puts a mark on whichever neutral ground it reads best against, its own colour untouched", () => {
    expect(plateFor("#0133b2")).toBe("paper"); // Rue's blue
    expect(plateFor("#d3908f")).toBe("ink"); // Drops' pink
    expect(plateFor("#000000")).toBe("paper"); // Sash's black
    expect(plateFor("#ffffff")).toBe("ink");
  });
});
