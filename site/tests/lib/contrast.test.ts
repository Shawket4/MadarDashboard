import { describe, expect, it } from "vitest";
import { luminance, contrast, parseHex } from "@/lib/contrast";

describe("contrast", () => {
  it("reads #RRGGBB, either case", () => {
    expect(parseHex("#14181E")).toEqual([20, 24, 30]);
    expect(parseHex("#eff3f4")).toEqual([239, 243, 244]);
  });
  it("refuses anything else", () => {
    for (const bad of ["#fff", "14181e", "#14181e00", "red", ""]) expect(() => parseHex(bad)).toThrow(/colour/);
  });
  it("gives black 0 and white 1", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#ffffff")).toBeCloseTo(1, 10);
  });
  it("matches WCAG's ratio, whichever way round", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#777777")).toBe(1);
    // The brand kit's own figure: Ink on Paper, 15.94.
    expect(contrast("#14181e", "#eff3f4")).toBeCloseTo(15.94, 1);
  });
});
