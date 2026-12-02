import { describe, expect, it } from "vitest";
import { campaignParams, withCampaign, carried, isSignupLink } from "@/lib/utm";

describe("campaign tags", () => {
  it("keeps the campaign's tags and click ids, nothing else", () => {
    expect(campaignParams("?utm_source=instagram&utm_medium=bio&page=2&fbclid=abc&q=x")).toBe("utm_source=instagram&utm_medium=bio&fbclid=abc");
    expect(campaignParams("?gclid=1")).toBe("gclid=1");
    expect(campaignParams("?page=2")).toBe("");
    expect(campaignParams("")).toBe("");
    expect(campaignParams("?utm_=x&xutm_source=y&utm_sourcex=1")).toBe("utm_sourcex=1");
  });
  it("copies them onto a link, over what it already carries", () => {
    expect(withCampaign("https://madar-pos.cloud/signup?lang=ar", "utm_source=ig&utm_campaign=free")).toBe("https://madar-pos.cloud/signup?lang=ar&utm_source=ig&utm_campaign=free");
    expect(withCampaign("https://madar-pos.cloud/signup?lang=en&utm_source=old", "utm_source=new")).toBe("https://madar-pos.cloud/signup?lang=en&utm_source=new");
    expect(withCampaign("https://madar-pos.cloud/signup", "")).toBe("https://madar-pos.cloud/signup");
  });
  it("carries this page's tags for the visit, or the ones an earlier page stored", () => {
    expect(carried("utm_source=a", "utm_source=old")).toEqual({ carry: "utm_source=a", store: "utm_source=a" });
    expect(carried("", "utm_source=old")).toEqual({ carry: "utm_source=old", store: null });
    expect(carried("", null)).toEqual({ carry: "", store: null });
  });
  it("knows the dashboard's sign-up link from any other", () => {
    expect(isSignupLink("https://madar-pos.cloud/signup?lang=ar")).toBe(true);
    expect(isSignupLink("https://madar-pos.cloud/signup")).toBe(true);
    for (const no of ["https://madar-pos.cloud/", "https://madar-pos.cloud/signup/x", "https://evil.example/signup", "https://notmadar-pos.cloud/signup", "/signup", "mailto:a@b.c", ""]) expect(isSignupLink(no)).toBe(false);
  });
});
