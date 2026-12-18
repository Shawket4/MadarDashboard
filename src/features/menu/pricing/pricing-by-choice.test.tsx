/**
 * Pricing & availability › Add-ons grouped by choice: headings in the choices' order, an option under its group,
 * the "Other" group, the same override write as the flat list, and the view switch in the URL.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import("@/test/url-search-mock")).routerMock(),
}));

vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: "b-1", isAllBranches: false }) }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => true }));
vi.mock("./util", () => ({ invalidatePricingOverrides: vi.fn() }));
vi.mock("../util", () => ({ invalidateCatalog: vi.fn() }));

const addon = (id: string, name: string, price: number) => ({
  id, name, name_translations: null, default_price: price, addon_type: "extra", is_active: true, org_id: "org-1",
});
const ADDONS = [addon("o-oat", "Oat", 400), addon("o-soy", "Soy", 300), addon("o-vanilla", "Vanilla", 500), addon("o-loose", "Loose", 100)];
const opt = (id: string, name: string, price: number) => ({ id, name, price, is_active: true, recipe: [], staff_default: false });
const DOCS: Record<string, unknown> = {
  "c-milk": { id: "c-milk", name: "Milk", kind: "list", is_active: true, sort: 0, options: [opt("o-oat", "Oat", 400), opt("o-soy", "Soy", 300)], used_on: [], branches: [], prices: [] },
  "c-syrup": { id: "c-syrup", name: "Syrup", kind: "list", is_active: true, sort: 1, options: [opt("o-vanilla", "Vanilla", 500)], used_on: [], branches: [], prices: [] },
};
const SUMMARIES = [
  { id: "c-milk", name: "Milk", kind: "list", is_active: true, option_count: 2 },
  { id: "c-syrup", name: "Syrup", kind: "list", is_active: true, option_count: 1 },
];

const putPriceOverride = vi.fn().mockResolvedValue({});
vi.mock("@/data/api/generated/api", () => ({
  useListBranches: () => ({ data: [{ id: "b-1", name: "Main" }], isLoading: false }),
  useListMenuCatalog: () => ({ data: { data: [], total: 0, total_pages: 0 }, isLoading: false, isError: false, isFetching: false }),
  useListAddonCatalog: () => ({ data: { data: ADDONS, total: ADDONS.length, total_pages: 1 }, isLoading: false, isError: false, isPlaceholderData: false, refetch: vi.fn() }),
  useListBranchAddonOverrides: () => ({ data: [], isLoading: false, isError: false }),
  useListBranchDoseStops: () => ({ data: [], isLoading: false, isError: false }),
  useListChannelAddonOverrides: () => ({ data: [] }),
  useGetStudio: () => ({ data: undefined, isLoading: false, isError: false }),
  useListChoices: () => ({ data: SUMMARIES, isLoading: false, isError: false, refetch: vi.fn() }),
  getChoice: (id: string) => Promise.resolve(DOCS[id]),
  getListMenuCatalogQueryKey: (p: unknown) => ["catalog", p],
  getListAddonCatalogQueryKey: (p: unknown) => ["addons", p],
  putPriceOverride: (b: unknown) => putPriceOverride(b),
  deletePriceOverride: vi.fn(),
}));

const { urlSearch } = await import("@/test/url-search-mock");
await import("@/i18n");
const { PricingAvailabilityPage } = await import("./pricing-availability-page");

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}><PricingAvailabilityPage /></QueryClientProvider>);
}

const priceBox = (card: HTMLElement) => within(card).getAllByRole("spinbutton")[0];
const cardOf = (name: string) => screen.getByText(name).closest("div.rounded-xl") as HTMLElement;

beforeEach(() => {
  urlSearch.reset({ tab: "addons" });
  putPriceOverride.mockClear();
});

describe("Pricing add-ons, By choice", () => {
  it("is the default view: choices in their order, each option under its group, the rest under Other", async () => {
    wrap();
    const headings = await screen.findAllByRole("heading", { level: 2 });
    expect(headings.map((h) => h.textContent?.replace(/\d+ options?$/, "").trim())).toEqual(["Milk", "Syrup", "Other"]);
    const milk = headings[0].closest("section") as HTMLElement;
    expect(within(milk).getByText("Oat")).toBeInTheDocument();
    expect(within(milk).getByText("Soy")).toBeInTheDocument();
    expect(within(milk).queryByText("Vanilla")).toBeNull();
    const other = headings[2].closest("section") as HTMLElement;
    expect(within(other).getByText("Loose")).toBeInTheDocument();
  });

  it("an edit sends the same override request as the flat list", async () => {
    const body = {
      scope: "branch", branch_id: "b-1", channel: null, target_type: "modifier_option", target_id: "o-oat", price: 450, is_available: null,
    };
    wrap();
    await screen.findByText("Oat");
    fireEvent.change(priceBox(cardOf("Oat")), { target: { value: "4.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(putPriceOverride).toHaveBeenCalledTimes(1));
    expect(putPriceOverride).toHaveBeenCalledWith(body);
    // Let the save settle (its state updates) before switching views.
    await act(async () => {});

    putPriceOverride.mockClear();
    act(() => urlSearch.reset({ tab: "addons", view: "all" }));
    await waitFor(() => expect(screen.queryAllByRole("heading", { level: 2 })).toHaveLength(0));
    fireEvent.change(priceBox(cardOf("Oat")), { target: { value: "4.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(putPriceOverride).toHaveBeenCalledTimes(1));
    expect(putPriceOverride).toHaveBeenCalledWith(body);
    await act(async () => {});
  });

  it("the switch lives in the URL, and the default is not written", async () => {
    wrap();
    await screen.findByText("Oat");
    expect(screen.getByRole("radio", { name: "By choice" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "All options" }));
    expect(urlSearch.get().view).toBe("all");
    await waitFor(() => expect(screen.queryAllByRole("heading", { level: 2 })).toHaveLength(0));
    fireEvent.click(screen.getByRole("radio", { name: "By choice" }));
    expect(urlSearch.get().view).toBeUndefined();
  });
});
