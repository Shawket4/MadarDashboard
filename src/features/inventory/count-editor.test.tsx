/**
 * B2 / W9 (INV-CNT-041): clearing a counted figure used to send nothing, so
 * the server kept the old figure and finalize used it while the screen said
 * "not counted". The cleared row is now sent as `counted_qty: null` before
 * finalize, so the server un-counts it.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const upsertItems = vi.fn().mockResolvedValue({});
const finalizeStocktake = vi.fn().mockResolvedValue({});
const stocktake = {
  id: "st-1",
  status: "in_progress",
  started_at: "2026-10-10T08:00:00Z",
  variance_threshold_pct: 10,
  scope: { kind: "full" },
  items: [
    { org_ingredient_id: "milk", ingredient_name: "Milk", unit: "ml", category_id: "c", category_name: "Dairy", opening_qty: 1000, book_qty: 1000, unit_cost: null, is_new: false, counted_qty: 990, variance_reason: null },
    { org_ingredient_id: "beans", ingredient_name: "Beans", unit: "g", category_id: "c2", category_name: "Coffee", opening_qty: 500, book_qty: 500, unit_cost: null, is_new: false, counted_qty: null, variance_reason: null },
  ],
};

vi.mock("@tanstack/react-router", async () => ({
  ...(await import("@/test/url-search-mock")).routerMock(), Link: (p: { children: ReactNode }) => <a>{p.children}</a> }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
let catalog: unknown[] = [];
vi.mock("@/data/api/generated/api", () => ({
  useGetStocktake: () => ({ data: stocktake, isLoading: false, error: null }),
  useListCatalog: () => ({ data: catalog }),
  upsertItems: (...a: unknown[]) => upsertItems(...a),
  finalizeStocktake: (...a: unknown[]) => finalizeStocktake(...a),
  cancelStocktake: vi.fn(),
}));
let held: string[] = ["inventory.counts.read", "inventory.counts.edit"];
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }),
  };
});
vi.mock("./lib", async () => ({
  ...(await vi.importActual<typeof import("./lib")>("./lib")),
  invalidateInventory: vi.fn(),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CountEditor } = await import("./count-editor");

describe("CountEditor un-count (W9, B2)", () => {
  it("a cleared figure reads not counted and is sent as null before finalize", async () => {
    const onFinalized = vi.fn();
    render(<CountEditor stocktakeId="st-1" onFinalized={onFinalized} onCancelled={vi.fn()} />);
    const milk = screen.getByLabelText("Counted Milk");
    expect(milk).toHaveValue(990);
    expect(screen.getAllByText("not counted")).toHaveLength(1);

    fireEvent.change(milk, { target: { value: "" } });
    expect(screen.getAllByText("not counted")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Review & finalize" }));
    await waitFor(() => expect(finalizeStocktake).toHaveBeenCalledWith("st-1"));
    // Only the row the server held is un-counted; the never-counted one is not sent.
    expect(upsertItems).toHaveBeenCalledWith("st-1", { items: [{ org_ingredient_id: "milk", counted_qty: null }] });
    expect(upsertItems.mock.invocationCallOrder[0]).toBeLessThan(finalizeStocktake.mock.invocationCallOrder[0]);
    expect(onFinalized).toHaveBeenCalledWith("st-1");
  });
});

describe("CountEditor: an ingredient added after a full count opened", () => {
  it("offers Add an item only when the catalog holds one the count does not", () => {
    catalog = [];
    const { unmount } = render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    expect(screen.queryByText("Add an item…")).toBeNull();
    unmount();

    // Milk is already in the count; Syrup was added to the catalog since.
    catalog = [
      { id: "milk", name: "Milk", unit: "ml", category_id: "c", category_name: "Dairy", is_active: true },
      { id: "syrup", name: "Syrup", unit: "g", category_id: "c3", category_name: "Syrups", is_active: true },
    ];
    render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    expect(screen.getByText("Add an item…")).toBeInTheDocument();
    catalog = [];
  });
});

/**
 * Counting, finalizing and cancelling all ask for `inventory.counts.edit`
 * (stocktakes:update). Someone who may only READ counts sees the open count,
 * with nothing to type and no Finalize or Cancel (sweep WEB-21).
 */
describe("CountEditor without inventory.counts.edit", () => {
  it("shows the count read-only", () => {
    held = ["inventory.counts.read"];
    catalog = [{ id: "syrup", name: "Syrup", unit: "g", category_id: "c3", category_name: "Syrups", is_active: true }];
    render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    expect(screen.getByLabelText("Counted Milk")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Review & finalize" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel stocktake" })).toBeNull();
    expect(screen.queryByText("Add an item…")).toBeNull();
    held = ["inventory.counts.read", "inventory.counts.edit"];
    catalog = [];
  });
});

/*
 * Opening a count is not an edit: the figures it loads were never typed, so
 * nothing is saved until someone types (review of WEB-21). For someone without
 * inventory.counts.edit the hydration's save was a 403 toast on every open.
 */
describe("CountEditor autosave", () => {
  const settle = () => new Promise((r) => setTimeout(r, 1600));

  it("opening a count saves nothing", async () => {
    upsertItems.mockClear();
    render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    await settle();
    expect(upsertItems).not.toHaveBeenCalled();
  });

  it("without inventory.counts.edit nothing is ever saved", async () => {
    upsertItems.mockClear();
    held = ["inventory.counts.read"];
    render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    await settle();
    expect(upsertItems).not.toHaveBeenCalled();
    held = ["inventory.counts.read", "inventory.counts.edit"];
  });

  it("a typed figure is still saved", async () => {
    upsertItems.mockClear();
    render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    await settle();
    fireEvent.change(screen.getByLabelText("Counted Beans"), { target: { value: "480" } });
    await waitFor(() => expect(upsertItems).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(upsertItems.mock.calls[0][1].items).toEqual(expect.arrayContaining([expect.objectContaining({ org_ingredient_id: "beans", counted_qty: 480 })]));
  });
});

// WEB-U10: the autosave waits 1.2 s after the last keystroke, and leaving the page cleared the timer with no
// final save, so a figure typed just before leaving was lost.
describe("CountEditor: leaving the page (WEB-U10)", () => {
  it("saves a figure typed just before leaving, without waiting for the autosave", async () => {
    upsertItems.mockClear();
    const { unmount } = render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Counted Beans"), { target: { value: "480" } });
    expect(upsertItems).not.toHaveBeenCalled();
    unmount();
    await waitFor(() => expect(upsertItems).toHaveBeenCalledTimes(1));
    expect(upsertItems).toHaveBeenCalledWith("st-1", { items: expect.arrayContaining([expect.objectContaining({ org_ingredient_id: "beans", counted_qty: 480 })]) });
  });

  it("leaving with nothing typed sends nothing", async () => {
    upsertItems.mockClear();
    const { unmount } = render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    unmount();
    await new Promise((r) => setTimeout(r, 50));
    expect(upsertItems).not.toHaveBeenCalled();
  });
});

// FDASH-U2: every save sent every row with a figure in this editor's copy, so two people counting one open
// count on two devices wrote their stale copies over each other's figures (last save wins per row). A save
// now sends only the rows changed on this screen since the last save that landed.
describe("CountEditor: two devices on one count (FDASH-U2)", () => {
  it("a save sends only the rows changed here, never the figures the count opened with", async () => {
    upsertItems.mockClear();
    const { unmount } = render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Counted Beans"), { target: { value: "480" } });
    unmount();
    await waitFor(() => expect(upsertItems).toHaveBeenCalledTimes(1));
    expect(upsertItems).toHaveBeenCalledWith("st-1", { items: [{ org_ingredient_id: "beans", counted_qty: 480, variance_reason: null }] });
  });

  it("a row whose save failed is sent again with the next one", async () => {
    upsertItems.mockClear();
    upsertItems.mockRejectedValueOnce(new Error("offline"));
    render(<CountEditor stocktakeId="st-1" onFinalized={vi.fn()} onCancelled={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Counted Beans"), { target: { value: "480" } });
    fireEvent.click(screen.getByRole("button", { name: "Review & finalize" }));
    await waitFor(() => expect(upsertItems).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByLabelText("Counted Milk"), { target: { value: "970" } });
    fireEvent.click(screen.getByRole("button", { name: "Review & finalize" }));
    await waitFor(() => expect(upsertItems).toHaveBeenCalledTimes(2));
    const ids = (upsertItems.mock.calls[1][1] as { items: { org_ingredient_id: string }[] }).items.map((i) => i.org_ingredient_id);
    expect(ids.sort()).toEqual(["beans", "milk"]);
  });
});
