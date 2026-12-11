/**
 * An ingredient's cost is stored to six decimals of a piastre; the dialog
 * rounded what it sent to whole piastres, and re-sent the (rounded) seeded cost
 * on every edit, so editing only the supplier moved milk from 4.568 to 5
 * piastres/ml and salt at 0.4 piastres/g became free (sweep WEB-17).
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { OrgIngredient } from "@/data/api/generated/models";

const updateCatalogItem = vi.fn().mockResolvedValue({});
const createCatalogItem = vi.fn().mockResolvedValue({ id: "new" });
vi.mock("@/data/api/generated/api", () => ({
  createCatalogItem: (...a: unknown[]) => createCatalogItem(...a),
  createIngredientCategory: vi.fn(),
  setParLevels: vi.fn(),
  updateCatalogItem: (...a: unknown[]) => updateCatalogItem(...a),
  useListIngredientCategories: () => ({ data: [{ id: "cat-1", name: "Dairy", slug: "general" }] }),
  useListSuppliers: () => ({ data: [] }),
}));
vi.mock("./archive", () => ({ archivedNameHolder: () => null, unarchiveIngredient: vi.fn() }));
vi.mock("./lib", async () => ({ ...(await vi.importActual<typeof import("./lib")>("./lib")), invalidateInventory: vi.fn() }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ItemDialog } = await import("./item-dialog");

const milk = { id: "milk", name: "Milk", unit: "ml", category_id: "cat-1", cost_per_unit: 4.568, supplier_id: null, description: null } as unknown as OrgIngredient;

beforeEach(() => {
  updateCatalogItem.mockClear();
  createCatalogItem.mockClear();
});

describe("ItemDialog cost per unit", () => {
  it("shows the stored cost exactly, and an edit that leaves it alone does not send it", async () => {
    render(<ItemDialog orgId="org-1" open onOpenChange={vi.fn()} item={milk} branches={[]} />);
    expect(screen.getByPlaceholderText("—")).toHaveValue(0.04568);
    const name = screen.getByDisplayValue("Milk");
    await userEvent.clear(name);
    await userEvent.type(name, "Full-cream milk");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(updateCatalogItem).toHaveBeenCalled());
    const body = updateCatalogItem.mock.calls[0][2] as Record<string, unknown>;
    expect(body.name).toBe("Full-cream milk");
    expect("cost_per_unit" in body).toBe(false);
  });

  it("a typed cost keeps its fraction of a piastre", async () => {
    render(<ItemDialog orgId="org-1" open onOpenChange={vi.fn()} item={null} branches={[]} />);
    await userEvent.type(screen.getByRole("textbox"), "Salt");
    await userEvent.type(screen.getByPlaceholderText("—"), "0.0040");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(createCatalogItem).toHaveBeenCalled());
    expect((createCatalogItem.mock.calls[0][1] as Record<string, unknown>).cost_per_unit).toBe(0.4);
  });

  it("a changed cost on an edit is sent, exactly", async () => {
    render(<ItemDialog orgId="org-1" open onOpenChange={vi.fn()} item={milk} branches={[]} />);
    const cost = screen.getByPlaceholderText("—");
    await userEvent.clear(cost);
    await userEvent.type(cost, "0.0475");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(updateCatalogItem).toHaveBeenCalled());
    expect((updateCatalogItem.mock.calls[0][2] as Record<string, unknown>).cost_per_unit).toBe(4.75);
  });
});
