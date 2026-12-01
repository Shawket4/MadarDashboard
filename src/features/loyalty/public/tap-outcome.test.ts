import { describe, expect, it } from "vitest";

import { isStandCode, tapOutcome, TAP_OUTCOMES } from "./tap-outcome";

describe("tapOutcome (`?r=` on /tapped/<code>)", () => {
  it("takes each outcome the server redirects with", () => {
    for (const r of TAP_OUTCOMES) expect(tapOutcome(`?r=${r}`)).toBe(r);
    expect([...TAP_OUTCOMES]).toEqual(["sent", "waiting", "cooldown", "busy", "link", "offline", "off"]);
  });

  it("reads a missing or unknown outcome as off", () => {
    expect(tapOutcome("")).toBe("off");
    expect(tapOutcome("?r=")).toBe("off");
    expect(tapOutcome("?r=SENT")).toBe("off");
    expect(tapOutcome("?r=accepted")).toBe("off");
    expect(tapOutcome("?x=sent")).toBe("off");
  });
});

describe("isStandCode", () => {
  it("is 12 characters of A-Z and 2-7, nothing else", () => {
    expect(isStandCode("ABCDEFGHIJKL")).toBe(true);
    expect(isStandCode("ABCD2345WXYZ")).toBe(true);
    expect(isStandCode("ABCDEFGHIJK")).toBe(false);
    expect(isStandCode("ABCDEFGHIJKLM")).toBe(false);
    expect(isStandCode("abcdefghijkl")).toBe(false);
    expect(isStandCode("ABCDEFGHIJK1")).toBe(false);
    expect(isStandCode("../../x?y=1#")).toBe(false);
  });
});
