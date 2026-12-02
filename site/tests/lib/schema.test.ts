import { describe, expect, it } from "vitest";
import { organization, website, softwareApplication, freeApplication, rewardsApplication, faqPage, foodicsHowTo, breadcrumbs, ORG_ID } from "@/lib/schema";
import { PLAN_PRICES } from "@/lib/pricing";
import { REWARDS_PRICES } from "@/lib/rewards";
import { t } from "@/i18n";

const json = (o: unknown) => JSON.parse(JSON.stringify(o));

describe("structured data", () => {
  it("describes the organisation once, and everything else points at it", () => {
    const org = organization();
    expect(org["@type"]).toBe("Organization");
    expect(org["@id"]).toBe(ORG_ID);
    expect(org.url).toBe("https://get.madar-pos.cloud/");
    expect(org.contactPoint[0]?.telephone).toBe("+201211116899");
    expect(website().publisher).toEqual({ "@id": ORG_ID });
    expect(softwareApplication("en", "home").publisher).toEqual({ "@id": ORG_ID });
  });
  it("offers the two paid plans at their monthly price, in EGP", () => {
    const app = softwareApplication("en", "pricing");
    expect(app.url).toBe("https://get.madar-pos.cloud/en/pricing/");
    expect(app.offers.map((o) => [o.name, o.price, o.priceCurrency])).toEqual([
      ["Essential Café", PLAN_PRICES.essential.monthly, "EGP"],
      ["Advanced Operation", PLAN_PRICES.advanced.monthly, "EGP"],
    ]);
    expect(softwareApplication("ar", "home").offers[0]?.name).toBe(t("ar").pricing.plans[0]?.name);
  });
  it("offers Madar Free at 0 EGP", () => {
    const free = freeApplication("ar");
    expect(free.offers.price).toBe(0);
    expect(free.isAccessibleForFree).toBe(true);
    expect(free.url).toBe("https://get.madar-pos.cloud/free/ar/");
  });
  it("offers Rewards by Madar once per term", () => {
    const r = rewardsApplication("en");
    expect(r.name).toBe("Rewards by Madar");
    expect(r.alternateName).toBe("مكافآت من مدار");
    expect(r.offers.map((o) => o.price)).toEqual(Object.values(REWARDS_PRICES));
    expect(r.offers[0]?.url).toBe("https://get.madar-pos.cloud/en/pricing/#rewards");
  });
  it("writes a FAQ page of the questions shown", () => {
    const faq = faqPage("en", [{ q: "Q?", a: "A." }]);
    expect(json(faq).mainEntity).toEqual([{ "@type": "Question", name: "Q?", acceptedAnswer: { "@type": "Answer", text: "A." } }]);
  });
  it("writes the Foodics steps as a HowTo whose steps link to the page's own", () => {
    const how = foodicsHowTo("en");
    expect(how.step).toHaveLength(t("en").foodics.steps.length);
    expect(how.step[1]).toMatchObject({ position: 2, url: "https://get.madar-pos.cloud/en/#foodics-2" });
  });
  it("leads from home to the page", () => {
    const crumbs = breadcrumbs("ar", "pricing").itemListElement;
    expect(crumbs.map((c) => c.item)).toEqual(["https://get.madar-pos.cloud/ar/", "https://get.madar-pos.cloud/ar/pricing/"]);
    expect(crumbs.map((c) => c.position)).toEqual([1, 2]);
    expect(breadcrumbs("en", "free").itemListElement[1]?.item).toBe("https://get.madar-pos.cloud/free/en/");
  });
  it("is plain JSON: no undefined, no functions", () => {
    for (const block of [organization(), website(), softwareApplication("en", "home"), freeApplication("en"), rewardsApplication("ar"), foodicsHowTo("ar"), breadcrumbs("en", "faq")]) {
      expect(json(block)).toEqual(block);
    }
  });
});
