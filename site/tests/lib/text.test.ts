import { describe, expect, it } from "vitest";
import { pad2, fmtNumber, words, firstSentence, splitFigures, bareZeros, fill, stripEnd } from "@/lib/text";

describe("text helpers", () => {
  it("pads a counter to two digits", () => {
    expect(pad2(1)).toBe("01");
    expect(pad2(12)).toBe("12");
  });
  it("writes figures with Western digits and commas, in any language", () => {
    expect(fmtNumber(3000)).toBe("3,000");
    expect(fmtNumber(70.9, 1)).toBe("70.9");
    expect(fmtNumber(32, 2)).toBe("32.00");
  });
  it("splits a heading into words, never letters (Arabic joins)", () => {
    expect(words("Know what every cup costs you.")).toEqual(["Know", "what", "every", "cup", "costs", "you."]);
    expect(words("اعرف كل كوباية بتكلفك كام.")).toHaveLength(5);
    expect(words("  two   spaces ")).toEqual(["two", "spaces"]);
    expect(words("")).toEqual([]);
  });
  it("takes a first sentence, in either language", () => {
    expect(firstSentence("One. Two.")).toBe("One.");
    expect(firstSentence("في حاجة تانية؟ اسألنا.")).toBe("في حاجة تانية؟");
    expect(firstSentence("No full stop")).toBe("No full stop");
  });
  it("separates figures from words so figures can be set in Plex Mono", () => {
    expect(splitFigures("from 3,000 EGP a month")).toEqual([{ text: "from " }, { num: "3,000" }, { text: " EGP a month" }]);
    expect(splitFigures("0 جنيه")).toEqual([{ num: "0" }, { text: " جنيه" }]);
    expect(splitFigures("no figures")).toEqual([{ text: "no figures" }]);
    expect(splitFigures("60%")).toEqual([{ num: "60%" }]);
  });
  it("finds a bare 0 (which Plex Sans Arabic draws like ٥), not the zeros inside a figure", () => {
    expect(bareZeros("المرتب: 0 جنيه")).toEqual(["0"]);
    expect(bareZeros("من 3,000 جنيه")).toEqual([]);
    expect(bareZeros("هدف الـ60%")).toEqual([]);
    expect(bareZeros("0.00")).toEqual(["0.00"]);
    expect(bareZeros("ولا جنيه")).toEqual([]);
    expect(bareZeros("10 و 0")).toEqual(["0"]);
    expect(bareZeros("07:00")).toEqual([]); // a clock is one figure
    expect(bareZeros("00:00")).toEqual(["00:00"]);
  });
  it("fills a template's names", () => {
    expect(fill("{area} in Features", { area: "Loyalty" })).toBe("Loyalty in Features");
    expect(fill("{plan}, {term}", { plan: "A", term: "B" })).toBe("A, B");
    expect(() => fill("{missing}", {})).toThrow(/missing/);
  });
  it("drops a trailing full stop or question mark from a heading used as a link", () => {
    expect(stripEnd("See exactly where Free ends.")).toBe("See exactly where Free ends");
    expect(stripEnd("فين الخدعة؟")).toBe("فين الخدعة");
    expect(stripEnd("No stop")).toBe("No stop");
  });
});
