import { describe, expect, it } from "vitest";
import { SITE_URL, signupHref, whatsappHref, absoluteUrl, legalHref, ogImagePath, PHONE_E164, PHONE_HREF, PHONE_DISPLAY, EMAIL_HREF, STORE_URLS, WHATSAPP_URL } from "@/lib/site";

describe("the site's links", () => {
  it("signs up in the page's language", () => {
    expect(signupHref("ar")).toBe("https://madar-pos.cloud/signup?lang=ar");
    expect(signupHref("en")).toBe("https://madar-pos.cloud/signup?lang=en");
  });
  it("opens WhatsApp on Madar's number with a message in the page's language", () => {
    const en = new URL(whatsappHref("en"));
    expect(en.origin + en.pathname).toBe("https://wa.me/201211116899");
    expect(en.searchParams.get("text")).toMatch(/^Hi Madar/);
    expect(new URL(whatsappHref("ar")).searchParams.get("text")).toMatch(/^أهلًا مدار/);
    expect(new URL(whatsappHref("en", "Essential Café, for 1 year & more")).searchParams.get("text")).toBe("Essential Café, for 1 year & more");
    expect(WHATSAPP_URL).toBe("https://wa.me/201211116899");
  });
  it("writes one phone number three ways", () => {
    expect(PHONE_E164).toBe("+201211116899");
    expect(PHONE_HREF).toBe("tel:+201211116899");
    expect(PHONE_DISPLAY.replace(/\s/g, "")).toBe(PHONE_E164);
    expect(EMAIL_HREF.startsWith("mailto:")).toBe(true);
  });
  it("makes an address absolute on the site", () => {
    expect(SITE_URL).toBe("https://get.madar-pos.cloud");
    expect(absoluteUrl("/en/pricing/")).toBe("https://get.madar-pos.cloud/en/pricing/");
    expect(absoluteUrl("/")).toBe("https://get.madar-pos.cloud/");
  });
  it("links the legal site's documents", () => {
    expect(legalHref("terms")).toBe("https://legal.madar-pos.cloud/terms-of-service.html");
    expect(legalHref("privacy")).toBe("https://legal.madar-pos.cloud/privacy-policy.html");
  });
  it("picks a page's share card, or the home card when it has none", () => {
    const cards = new Set(["en-home.jpg", "ar-home.jpg", "en-pricing.jpg"]);
    expect(ogImagePath("en", "pricing", cards)).toBe("/og/en-pricing.jpg");
    expect(ogImagePath("ar", "pricing", cards)).toBe("/og/ar-home.jpg");
    expect(ogImagePath("en", "notFound", cards)).toBe("/og/en-home.jpg");
    expect(() => ogImagePath("en", "home", new Set())).toThrow(/en-home\.jpg/);
  });
  it("lists the store listings there are", () => {
    expect(STORE_URLS.every((u) => u.startsWith("https://"))).toBe(true);
  });
});
