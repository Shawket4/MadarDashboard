import { act, render, screen } from "@testing-library/react";
import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { NavPrefetchProvider } from "@/lib/prefetch/nav-context";
import type { AddonCost, SkuCost } from "@/data/api/generated/models";
import { AddonCostCell, ItemSizePrices } from "./cost-cells";

// A live bug (2026-12-13): a shop that never entered ingredient costs saw every
// size on the menu cards read "Double — ⚠", "Iced — ⚠", a dash and a hover-only
// icon, with nothing saying they were COSTS, so they looked like broken prices.

async function renderIn(ui: () => React.ReactNode) {
  const root = createRootRoute({ component: () => <NavPrefetchProvider warm={() => {}}>{ui()}</NavPrefetchProvider> });
  const page = createRoute({ getParentRoute: () => root, path: "/" });
  const recipes = createRoute({ getParentRoute: () => root, path: "/menu/recipes" });
  const router = createRouter({ routeTree: root.addChildren([page, recipes]), history: createMemoryHistory({ initialEntries: ["/"] }) });
  await act(async () => {
    render(<RouterProvider router={router} />);
    await router.load();
  });
}

const sku = (size_label: string, cost: number | null, cost_missing: boolean): SkuCost =>
  ({ menu_item_id: "item-1", size_label, price: 13500, cost, cost_missing }) as unknown as SkuCost;

describe("ItemSizePrices (the menu card)", () => {
  it("lists every size with its PRICE, not a cost dash and a warning (owner, 2026-12-13)", async () => {
    await renderIn(() => <ItemSizePrices skus={[sku("Double", null, true), sku("Iced", null, true), sku("Single", null, true)]} />);
    expect(screen.getByText("Sizes")).toBeTruthy();
    expect(screen.getByText("Double")).toBeTruthy();
    expect(screen.getAllByText(/135\.00/).length).toBe(3);
    expect(screen.queryByText("—")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("adds the food-cost chip only beside a size whose cost is known", async () => {
    await renderIn(() => <ItemSizePrices skus={[sku("Single", 2700, false), sku("Double", null, true)]} />);
    expect(screen.getByText("20%")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("says nothing for a one-size item (the card's Price already shows it)", async () => {
    await renderIn(() => <div data-testid="box"><ItemSizePrices skus={[sku("one_size", null, true)]} /></div>);
    expect(screen.getByTestId("box").textContent).toBe("");
  });
});

describe("AddonCostCell", () => {
  it("on a card (hideUnknown) shows nothing for an unknown cost", async () => {
    const cost = { addon_item_id: "a-1", price: 500, cost: null, cost_missing: true } as unknown as AddonCost;
    await renderIn(() => <div data-testid="box"><AddonCostCell cost={cost} titled hideUnknown /></div>);
    expect(screen.getByTestId("box").textContent).toBe("");
  });

  it("words a missing cost and shows the fix as text", async () => {
    const cost = { addon_item_id: "a-1", price: 500, cost: null, cost_missing: true } as unknown as AddonCost;
    await renderIn(() => <AddonCostCell cost={cost} titled />);
    expect(screen.getByText("Food cost")).toBeTruthy();
    expect(screen.getByText("Not set")).toBeTruthy();
    expect(screen.getByText("Set ingredient costs")).toBeTruthy();
  });
});
