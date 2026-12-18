import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { OverflowText } from "./overflow-text";

// jsdom has no PointerEvent: carry pointerType the way a browser does.
beforeAll(() => {
  if (typeof window.PointerEvent === "undefined") {
    class PE extends MouseEvent {
      pointerType: string;
      constructor(type: string, init: MouseEventInit & { pointerType?: string } = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? "mouse";
      }
    }
    (window as unknown as { PointerEvent: unknown }).PointerEvent = PE;
  }
});

afterEach(() => vi.restoreAllMocks());

/** jsdom has no layout: say how wide the text is and how wide its box is. */
function size(el: HTMLElement, scroll: number, client: number) {
  Object.defineProperty(el, "scrollWidth", { configurable: true, value: scroll });
  Object.defineProperty(el, "clientWidth", { configurable: true, value: client });
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: 10 });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: 10 });
}

const FULL = "A very long customer name that does not fit";

describe("OverflowText", () => {
  it("shows the full text in a tooltip on hover when the text is cut", async () => {
    render(<OverflowText data-testid="t">{FULL}</OverflowText>);
    const el = screen.getByTestId("t");
    size(el, 300, 100);
    fireEvent.pointerMove(el, { pointerType: "mouse" });
    // Wait for the bubble itself: the trigger already matches the text.
    expect(await screen.findByRole("tooltip")).toHaveTextContent(FULL);
    expect(screen.getAllByText(FULL).length).toBeGreaterThan(1);
  });

  it("shows the full text on a touch tap when cut", async () => {
    render(<OverflowText data-testid="t">{FULL}</OverflowText>);
    const el = screen.getByTestId("t");
    size(el, 300, 100);
    fireEvent.pointerUp(el, { pointerType: "touch" });
    fireEvent.click(el);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(FULL);
  });

  it("uses the tooltip prop for the bubble", async () => {
    render(
      <OverflowText data-testid="t" tooltip="Override">
        {FULL}
      </OverflowText>,
    );
    const el = screen.getByTestId("t");
    size(el, 300, 100);
    fireEvent.pointerMove(el, { pointerType: "mouse" });
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Override");
  });

  it("shows nothing when the text fits", () => {
    render(<OverflowText data-testid="t">Short</OverflowText>);
    const el = screen.getByTestId("t");
    size(el, 100, 100);
    fireEvent.pointerMove(el, { pointerType: "mouse" });
    fireEvent.pointerUp(el, { pointerType: "touch" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("inside a button, a click still reaches the button", () => {
    const onClick = vi.fn();
    render(
      <button type="button" onClick={onClick}>
        <OverflowText data-testid="t">{FULL}</OverflowText>
      </button>,
    );
    const el = screen.getByTestId("t");
    size(el, 300, 100);
    fireEvent.pointerUp(el, { pointerType: "touch" });
    fireEvent.click(el);
    expect(onClick).toHaveBeenCalledTimes(1);
    // a tap on a control keeps its job: no tooltip from the tap
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("keeps the truncating classes, and clamps by lines", () => {
    render(
      <>
        <OverflowText data-testid="one">a</OverflowText>
        <OverflowText data-testid="two" lines={2}>
          b
        </OverflowText>
      </>,
    );
    expect(screen.getByTestId("one")).toHaveClass("truncate");
    expect(screen.getByTestId("two")).toHaveClass("line-clamp-2");
  });
});
