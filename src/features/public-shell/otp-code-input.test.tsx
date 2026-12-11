/**
 * The four code boxes: a digit typed right after they appear (or two digits
 * before React re-renders) must land where it was typed. The boxes used to
 * take focus back to the first one a frame after mounting, so someone already
 * typing had their next digit land on top of the first and the code came out
 * scrambled ("1234" read "34").
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { OtpCodeInput } = await import("./otp-code-input");

/** Hold every animation frame until the test lets it run. */
function holdFrames() {
  const frames: FrameRequestCallback[] = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => frames.push(cb));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  return () => frames.splice(0).forEach((cb) => cb(0));
}

const boxes = () => screen.getAllByRole<HTMLInputElement>("textbox", { name: "Verification code" });
const typeInto = (i: number, digit: string) => fireEvent.change(boxes()[i], { target: { value: digit } });

afterEach(() => vi.restoreAllMocks());

describe("OtpCodeInput", () => {
  it("keeps the place of someone typing before the first frame", () => {
    const runFrames = holdFrames();
    const onComplete = vi.fn();
    render(<OtpCodeInput onComplete={onComplete} />);
    typeInto(0, "1");
    typeInto(1, "2");
    expect(document.activeElement).toBe(boxes()[2]);
    // The frame queued at mount runs now: it must not pull focus back.
    runFrames();
    expect(document.activeElement).toBe(boxes()[2]);
    typeInto(2, "3");
    typeInto(3, "4");
    expect(onComplete).toHaveBeenCalledWith("1234");
    expect(boxes().map((b) => b.value)).toEqual(["1", "2", "3", "4"]);
  });

  it("focuses the first box when nothing was typed, and again after a reset", () => {
    const runFrames = holdFrames();
    const { rerender } = render(<OtpCodeInput onComplete={vi.fn()} />);
    runFrames();
    expect(document.activeElement).toBe(boxes()[0]);

    typeInto(0, "9");
    typeInto(1, "9");
    // A wrong code: the boxes empty and the first one takes focus again.
    rerender(<OtpCodeInput onComplete={vi.fn()} resetSignal={1} />);
    runFrames();
    expect(boxes().map((b) => b.value)).toEqual(["", "", "", ""]);
    expect(document.activeElement).toBe(boxes()[0]);
  });

  // An Arabic phone keyboard types ١٢٣٤: the boxes stripped every Arabic-Indic digit, so the code never
  // filled and the customer could not sign in (the class of WEB-U8).
  it("takes a code typed or pasted in Arabic-Indic digits", () => {
    const onComplete = vi.fn();
    render(<OtpCodeInput onComplete={onComplete} />);
    fireEvent.change(boxes()[0], { target: { value: "١٢٣٤" } });
    expect(onComplete).toHaveBeenCalledWith("1234");
  });
});
