import { describe, expect, it } from "vitest";
import { REWARDS, REWARDS_URL, REWARDS_PRICES, REWARDS_TERMS, rewardsSaving, fmtEgp } from "@/lib/rewards";

describe("Rewards by Madar", () => {
  it("has one name in each language and one host", () => {
    expect(REWARDS.name).toEqual({ en: "Rewards by Madar", ar: "مكافآت من مدار" });
    expect(REWARDS_URL).toBe("https://rewards.madar-pos.cloud/");
  });
  it("is sold for 3, 6 or 12 months, never monthly", () => {
    expect(REWARDS_TERMS).toEqual(["three", "six", "year"]);
    expect(REWARDS_PRICES).toEqual({ three: 1400, six: 2700, year: 5000 });
  });
  it("saves against paying the 3-month price again and again", () => {
    expect(rewardsSaving("three")).toBe(0);
    expect(rewardsSaving("six")).toBe(100);
    expect(rewardsSaving("year")).toBe(600);
  });
  it("writes a price the way the site writes figures", () => {
    expect(fmtEgp(1400)).toBe("1,400");
  });
});
