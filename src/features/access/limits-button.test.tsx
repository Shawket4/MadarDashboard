import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CAPABILITIES } from "@/generated/capabilities";
import { LimitsButton, fromDraft, hasLimits, toDraft } from "./limits-button";

describe("limits drafts", () => {
  it("types pounds and percent, stores minor units and basis points", () => {
    expect(fromDraft("max_amount", "50")).toBe(5000);
    expect(toDraft("max_amount", 5000)).toBe("50");
    expect(fromDraft("max_percent", "12.5")).toBe(1250);
    expect(fromDraft("max_age_minutes", "10")).toBe(10);
    expect(fromDraft("max_amount", "")).toBeNull();
  });

  it("an own-only limit counts as limited", () => {
    expect(hasLimits({ own: true })).toBe(true);
    expect(hasLimits({ own: false, max_amount: null })).toBe(false);
  });

  // WEB-U8: an Arabic keyboard types ٥٠; FDASH-U5's twin: "50..0" is not a number. Neither may become
  // "no limit" (a refund or discount ceiling silently removed).
  it("reads Arabic-Indic digits, and a typo is not a number, never no limit", () => {
    expect(fromDraft("max_amount", "٥٠")).toBe(5000);
    expect(fromDraft("max_percent", "١٢٫٥")).toBe(1250);
    expect(fromDraft("max_amount", "50..0")).toBeUndefined();
    expect(fromDraft("max_amount", "1.2.3")).toBeUndefined();
  });
});

describe("LimitsButton (WEB-U8)", () => {
  const meta = CAPABILITIES.find((c) => c.limits.includes("max_amount"))!;

  it("keeps a limit typed in Arabic-Indic digits and saves it", async () => {
    const u = userEvent.setup();
    const onSave = vi.fn();
    render(<LimitsButton meta={meta} value={null} disabled={false} onSave={onSave} />);
    await u.click(screen.getByRole("button", { name: "Limit" }));
    const box = screen.getByLabelText("Most per action (EGP)");
    await u.type(box, "٥٠");
    expect((box as HTMLInputElement).value).not.toBe("");
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ max_amount: 5000 }));
  });

  it("refuses a limit that is not a number instead of saving no limit", async () => {
    const u = userEvent.setup();
    const onSave = vi.fn();
    render(<LimitsButton meta={meta} value={{ max_amount: 5000 }} disabled={false} onSave={onSave} />);
    await u.click(screen.getByRole("button", { name: "Limited" }));
    const box = screen.getByLabelText("Most per action (EGP)");
    await u.clear(box);
    await u.type(box, "50..0");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(onSave).not.toHaveBeenCalled();
  });
});
