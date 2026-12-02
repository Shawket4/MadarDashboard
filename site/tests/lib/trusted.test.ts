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

import { inkBox, opticalFit } from "@/lib/trusted";

/** An RGBA image, transparent but for the given opaque rectangles. */
function picture(width: number, height: number, rects: [number, number, number, number][]): Uint8Array {
  const px = new Uint8Array(width * height * 4);
  for (const [x, y, w, h] of rects) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px[(j * width + i) * 4 + 3] = 255;
  return px;
}

describe("inkBox: where a logo is actually drawn, and how solidly", () => {
  it("finds the drawn box inside the file's padding, and how much of it is ink", () => {
    // A 100×100 file with a 60×40 block of ink at (20, 30).
    expect(inkBox(picture(100, 100, [[20, 30, 60, 40]]), 100, 100)).toEqual({ x: 20, y: 30, width: 60, height: 40, coverage: 1 });
    // Two thin bars spanning the same box: a light mark.
    const light = inkBox(picture(100, 100, [[20, 30, 60, 4], [20, 66, 60, 4]]), 100, 100);
    expect(light).toMatchObject({ x: 20, y: 30, width: 60, height: 40 });
    expect(light!.coverage).toBeCloseTo(0.2, 5);
  });
  it("ignores the faintest pixels (a soft edge is not the logo's box), and says null for an empty file", () => {
    const px = picture(10, 10, [[4, 4, 2, 2]]);
    px[3] = 10; // a nearly invisible speck in the corner
    expect(inkBox(px, 10, 10)).toMatchObject({ x: 4, y: 4, width: 2, height: 2 });
    expect(inkBox(new Uint8Array(400), 10, 10)).toBeNull();
  });
});

describe("opticalFit: logos of different shapes and weights, made to look one size", () => {
  const file = (w: number, h: number) => ({ width: w, height: h });
  const whole = (w: number, h: number, coverage: number) => ({ x: 0, y: 0, width: w, height: h, coverage });
  const weight = (f: ReturnType<typeof opticalFit>, coverage: number) => f.width * f.height * Math.sqrt(coverage);

  it("gives a wide solid mark, a medium one and a square light one the same visual weight", () => {
    const wide = opticalFit(file(800, 347), whole(800, 347, 0.78));
    const mid = opticalFit(file(800, 528), whole(800, 528, 0.42));
    expect(wide.height).toBeLessThan(mid.height); // the wide, heavy one is set lower
    expect(weight(wide, 0.78) / weight(mid, 0.42)).toBeGreaterThan(0.9);
    expect(weight(wide, 0.78) / weight(mid, 0.42)).toBeLessThan(1.1);
    // Its own shape is never bent.
    expect(wide.width / wide.height).toBeCloseTo(800 / 347, 1);
  });
  it("sizes by what is drawn, not by the file: padding is cut away, not shrunk into", () => {
    const padded = opticalFit(file(800, 772), { x: 80, y: 80, width: 640, height: 612, coverage: 0.34 });
    const tight = opticalFit(file(640, 612), whole(640, 612, 0.34));
    expect([padded.width, padded.height]).toEqual([tight.width, tight.height]);
    // The whole file is drawn larger than the box and shifted, so the box shows only the mark.
    expect(padded.image.width).toBeGreaterThan(padded.width);
    expect(padded.image.left).toBeLessThan(0);
    expect(padded.image.top).toBeLessThan(0);
    expect(padded.image.width / padded.image.height).toBeCloseTo(800 / 772, 1);
    expect(tight.image).toMatchObject({ left: 0, top: 0 });
  });
  it("keeps every mark within sensible bounds: no sliver, no giant", () => {
    // A banner is never wider than the cap (its height follows its shape); a tower is
    // never taller than the cap; an ordinary mark is never a sliver.
    const banner = opticalFit(file(2000, 100), whole(2000, 100, 0.9));
    expect(banner.width).toBe(140);
    expect(banner.width / banner.height).toBeCloseTo(20, 0);
    const tower = opticalFit(file(100, 1000), whole(100, 1000, 0.1));
    expect(tower.height).toBe(36);
    const heavy = opticalFit(file(900, 300), whole(900, 300, 1));
    expect(heavy.height).toBeGreaterThanOrEqual(16);
  });
  it("with nothing measured, falls back to the file's own box at a middling weight", () => {
    const f = opticalFit(file(300, 200), null);
    expect(f.width / f.height).toBeCloseTo(1.5, 1);
    expect(f.image).toMatchObject({ left: 0, top: 0, width: f.width, height: f.height });
  });
});
