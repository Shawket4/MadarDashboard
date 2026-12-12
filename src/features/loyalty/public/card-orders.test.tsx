import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PastOrder } from "@/data/api/generated/models/pastOrder";

let orders: PastOrder[] = [];
vi.mock("@/data/api/generated/api", () => ({
  useLoyaltyCardOrders: () => ({ data: { orders }, isLoading: false, isError: false }),
}));

const i18n = (await import("@/i18n")).default;
const { CardOrders, newestFirst } = await import("./card-orders");
const { setPublicZone } = await import("@/features/public-shell/use-public-zone");

const order = (id: string, placed_at: string, timezone = "Africa/Cairo"): PastOrder => ({
  id,
  placed_at,
  branch_name: "Zamalek",
  total: 12_500,
  items: ["2 × Latte"],
  timezone,
});

afterEach(() => setPublicZone("Africa/Cairo"));

describe("newestFirst", () => {
  it("puts the most recent visit at the top", () => {
    // "My last visit" moving to the bottom is not a subtle bug to a customer,
    // so the order is decided here rather than trusted from the wire.
    const sorted = newestFirst([
      order("a", "2026-09-01T10:00:00Z"),
      order("c", "2026-09-07T10:00:00Z"),
      order("b", "2026-09-04T10:00:00Z"),
    ]);
    expect(sorted.map((o) => o.id)).toEqual(["c", "b", "a"]);
  });

  it("does not mutate what it was given", () => {
    const input = [order("a", "2026-09-01T10:00:00Z"), order("b", "2026-09-04T10:00:00Z")];
    newestFirst(input);
    expect(input.map((o) => o.id)).toEqual(["a", "b"]);
  });
});

describe("CardOrders (sweep WEB-U3)", () => {
  it("prints each visit on its own branch's clock, whatever the card's zone", async () => {
    await i18n.changeLanguage("en");
    // The card is a Cairo shop's; this visit was at its Dubai branch (+04:00).
    setPublicZone("Africa/Cairo");
    orders = [{ ...order("d", "2026-12-10T08:00:00Z", "Asia/Dubai"), branch_name: "Dubai Mall" }];
    render(<CardOrders token="card-token" />);
    const when = screen.getByText(/10 Dec/);
    expect(when.textContent).toContain("12:00 PM");
    expect(when.textContent).not.toContain("10:00 AM");
  });

  it("falls back to the card's zone for a visit an older server sends without one", async () => {
    await i18n.changeLanguage("en");
    setPublicZone("America/New_York");
    orders = [{ ...order("n", "2026-12-10T15:00:00Z"), timezone: undefined as unknown as string }];
    render(<CardOrders token="card-token" />);
    expect(screen.getByText(/10 Dec/).textContent).toContain("10:00 AM");
  });
});
