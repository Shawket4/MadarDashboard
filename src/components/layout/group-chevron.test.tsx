/**
 * The open group's chevron points down in both directions. Only the closed
 * state mirrors for RTL; the open rotation must not be fought by an `rtl:`
 * rotate (it used to flip to point up in Arabic).
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async () => ({
  ...(await import("@/test/url-search-mock")).routerMock(),
  useLocation: () => ({ pathname: "/dashboard" }),
}));

const { GroupChevron } = await import("./app-sidebar");

describe("GroupChevron", () => {
  it("open rotates 90 deg with no RTL override; only closed mirrors in RTL", () => {
    render(<GroupChevron />);
    const cls = (screen.getByTestId("group-chevron").getAttribute("class") ?? "").split(/\s+/);
    expect(cls).toContain("group-data-[state=open]/collapsible:rotate-90");
    expect(cls).toContain("rtl:group-data-[state=closed]/collapsible:rotate-180");
    // nothing rotates the open state a second way, and no unconditional RTL rotation
    expect(cls).not.toContain("rtl:rotate-180");
    expect(cls.filter((c) => c.includes("-rotate-90"))).toEqual([]);
    expect(cls.filter((c) => c.startsWith("rtl:") && c.includes("state=open"))).toEqual([]);
  });
});
