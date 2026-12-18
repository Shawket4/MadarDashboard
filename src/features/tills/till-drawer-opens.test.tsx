import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { TillDrawerOpen } from "./api";

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { fmtDateTime } = await import("@/lib/format");
const { DrawerOpenList } = await import("./till-drawer-opens");

const press = (over: Partial<TillDrawerOpen> = {}): TillDrawerOpen => ({
  id: "d1",
  opened_by: "u1",
  opened_by_name: "Mona Adel",
  opened_at: "2026-12-11T09:00:00Z",
  device_id: "dev-1",
  device_code: "T1",
  ...over,
});

describe("drawer opened with no sale", () => {
  it("renders a row per press with who, when and the device, and the count", () => {
    render(<DrawerOpenList opens={[press(), press({ id: "d2", opened_by_name: "Omar Nabil", device_id: null, device_code: null })]} />);
    const rows = screen.getAllByTestId("drawer-open-row");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Mona Adel")).toBeInTheDocument();
    expect(rows[0]).toHaveTextContent(fmtDateTime("2026-12-11T09:00:00Z"));
    expect(within(rows[0]).getByTestId("drawer-open-device")).toHaveTextContent("T1");
    expect(within(rows[1]).getByText("Omar Nabil")).toBeInTheDocument();
    expect(within(rows[1]).queryByTestId("drawer-open-device")).toBeNull();
    const heading = within(screen.getByTestId("till-drawer-opens")).getByRole("heading");
    expect(heading).toHaveTextContent("Drawer opened with no sale");
    expect(heading).toHaveTextContent("2");
  });

  it("names nobody it does not know as Someone", () => {
    render(<DrawerOpenList opens={[press({ opened_by_name: null })]} />);
    expect(screen.getByTestId("drawer-open-row")).toHaveTextContent("Someone");
  });

  it("renders nothing when there are no presses", () => {
    for (const opens of [[], undefined, null]) {
      const { container, unmount } = render(<DrawerOpenList opens={opens} />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });

  it("has Arabic", async () => {
    await i18n.changeLanguage("ar");
    try {
      render(<DrawerOpenList opens={[press({ opened_by_name: null })]} />);
      expect(within(screen.getByTestId("till-drawer-opens")).getByRole("heading")).toHaveTextContent("فتح الدرج بدون بيع");
      expect(screen.getByTestId("drawer-open-row")).toHaveTextContent("شخص ما");
    } finally {
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });
});
