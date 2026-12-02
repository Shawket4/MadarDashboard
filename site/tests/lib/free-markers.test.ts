import { afterEach, describe, expect, it, vi } from "vitest";
import { FREE_KEYS, isFreeKey, freeLeaks } from "@/lib/free-markers";
import { leaves } from "@/lib/i18n-check";

describe("what counts as the Free plan's copy", () => {
  it("knows the Free plan's own keys", () => {
    expect(isFreeKey("freePage.title")).toBe(true);
    expect(isFreeKey("pricing.freePlan.cta")).toBe(true);
    expect(isFreeKey("nav.free")).toBe(true);
    expect(isFreeKey("nav.features")).toBe(false);
    expect(isFreeKey("pricing.free.title")).toBe(false); // the paid plans' free first month
    expect(isFreeKey("freeMonth.badge")).toBe(false);
    expect(FREE_KEYS.length).toBeGreaterThan(5);
  });
  it("finds the Free plan named in a line, in either language", () => {
    for (const line of [
      "Just need a till? Start on Madar Free", "Is there a free plan?", "Create your free account", "Sign up free", "for 0 EGP a month, for good",
      "an add-on to the free Madar plan", "https://madar-pos.cloud/signup?lang=en", "/free/en/", "https://get.madar-pos.cloud/free/",
      "مدار المجاني", "الباقة المجانية", "في باقة مجانية؟", "اعمل حسابك المجاني", "سجّل ببلاش", "بصفر جنيه في الشهر", "إضافة على باقة مدار المجانية", "إيه اللي في المجاني", "Free is one till",
    ]) {
      expect(freeLeaks(line).length, line).toBeGreaterThan(0);
    }
  });
  it("leaves the paid plans' free first month, a free reward and a free table alone", () => {
    for (const line of [
      "First month free", "Your first month is on us", "Book the free month on WhatsApp", "I'd like to hear about the free first month.", "An install slot is usually free within the week.",
      "A full card is a free reward", "Free tables on a date", "أول شهر ببلاش", "احجز الشهر المجاني على واتساب", "أعرف أكتر عن أول شهر المجاني", "الكارت الكامل مكافأة مجانية",
      "ميعاد تركيب فاضي", "/en/features/", "freedom", "carefree/",
    ]) {
      expect(freeLeaks(line), line).toEqual([]);
    }
  });
});

describe("with Free hidden", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  it("no line of copy outside the Free plan's own keys mentions it, in either language", async () => {
    vi.resetModules();
    vi.stubEnv("PUBLIC_SHOW_FREE", "false");
    const { en } = await import("@/i18n/en");
    const { ar } = await import("@/i18n/ar");
    const rewards = await import("@/i18n/pages/rewards");
    const leaks = [...leaves(en), ...leaves(ar)].filter(([path, line]) => !isFreeKey(path) && freeLeaks(line).length > 0);
    expect(leaks).toEqual([]);
    // A data page has no Free keys: none of its lines may name the Free plan.
    expect([...leaves(rewards.en), ...leaves(rewards.ar)].filter(([, line]) => freeLeaks(line).length > 0)).toEqual([]);
  });
  it("both languages still have the same lines", async () => {
    vi.resetModules();
    vi.stubEnv("PUBLIC_SHOW_FREE", "false");
    const { en } = await import("@/i18n/en");
    const { ar } = await import("@/i18n/ar");
    const { parity } = await import("@/lib/i18n-check");
    expect(parity(en, ar)).toEqual({ missing: [], extra: [] });
    expect(en.faq.items.some((i) => /free plan/i.test(i.q))).toBe(false);
  });
});
