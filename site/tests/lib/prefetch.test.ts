import { describe, expect, it } from "vitest";
import { prefetchTarget } from "@/lib/prefetch";

describe("which links are fetched ahead", () => {
  const here = "https://get.madar-pos.cloud/en/";
  it("another page of this site", () => {
    expect(prefetchTarget("/en/pricing/", here)).toBe("https://get.madar-pos.cloud/en/pricing/");
    expect(prefetchTarget("https://get.madar-pos.cloud/ar/", here)).toBe("https://get.madar-pos.cloud/ar/");
  });
  it("without its # part: the page is what is fetched", () => {
    expect(prefetchTarget("/en/features/#loyalty", here)).toBe("https://get.madar-pos.cloud/en/features/");
  });
  it("not this page, a # on it, another site, a file, or another kind of address", () => {
    for (const no of ["/en/", "#day", "/en/#day", "https://madar-pos.cloud/signup", "https://wa.me/2012", "mailto:a@b.c", "tel:+20", "/llms.txt", "/og/en-home.jpg", "/assets/x.js", "", "javascript:void(0)"]) {
      expect(prefetchTarget(no, here)).toBeNull();
    }
  });
});
