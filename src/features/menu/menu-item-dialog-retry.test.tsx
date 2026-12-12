/**
 * New item: Save again after a later step failed finishes the item it created,
 * never a second copy (sweep FDASH-W2-13; the Flutter dialog since 666d2bab).
 *
 * The dialog creates the item, then writes its sizes, each size's recipe, the
 * picture and the add-ons. When a later step failed, the created item's id was
 * dropped and Save again created a second "Spanish Latte" (the first active on
 * the till with sizes but no recipe).
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";

vi.mock("@/features/recipes/recipe-builder", () => ({ RecipeBuilder: () => null }));
vi.mock("@/features/recipes/util", () => ({ invalidateRecipes: vi.fn() }));
vi.mock("./category-dialog", () => ({ CategoryDialog: () => null }));
vi.mock("./util", () => ({ ONE_SIZE: "one_size", arOf: () => "", invalidateCatalog: vi.fn() }));

const api = vi.hoisted(() => ({
  createMenuItem: vi.fn(),
  updateMenuItem: vi.fn(),
  putSizes: vi.fn(),
  putModifierGroups: vi.fn(),
  listMenuItems: vi.fn(),
}));
vi.mock("@/data/api/generated/api", () => ({
  useGetOrg: () => ({ data: undefined }),
  createMenuItem: api.createMenuItem,
  listMenuItems: api.listMenuItems,
  putModifierGroups: api.putModifierGroups,
  putSizeRecipe: vi.fn().mockResolvedValue({}),
  putSizes: api.putSizes,
  updateMenuItem: api.updateMenuItem,
  uploadMenuItemImage: vi.fn(),
  useGetMenuItem: () => ({ data: undefined }),
  useGetStudio: () => ({ data: undefined }),
  useListAddonItems: () => ({ data: [] }),
  useListCatalog: () => ({ data: [] }),
  useListGroups: () => ({ data: [] }),
}));
vi.mock("@/data/api/custom-instance", () => ({ customInstance: vi.fn() }));

await import("@/i18n");
const { MenuItemDialog } = await import("./menu-item-dialog");

const categories = [{ id: "c-1", org_id: "org-1", name: "Coffee", is_active: true }];

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MenuItemDialog orgId="org-1" categories={categories as never} item={null} defaultCategoryId="c-1" open onOpenChange={() => {}} />
    </QueryClientProvider>,
  );
}

describe("New item: retrying a save that failed part-way", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.createMenuItem.mockResolvedValue({ id: "m-new" });
    api.updateMenuItem.mockResolvedValue({ id: "m-new" });
    api.putSizes.mockRejectedValueOnce(new Error("refused")).mockResolvedValue({ sizes: [] });
  });

  it("creates the item once; the retry updates the one it made", async () => {
    wrap();
    await userEvent.type(screen.getByLabelText("Name"), "Spanish Latte");
    const price = screen.getByLabelText(/^Price \(EGP\)$/i);
    await userEvent.clear(price);
    await userEvent.type(price, "95");
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    await waitFor(() => expect(api.putSizes).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    await waitFor(() => expect(api.putSizes).toHaveBeenCalledTimes(2));
    expect(api.createMenuItem).toHaveBeenCalledTimes(1);
    expect(api.updateMenuItem).toHaveBeenCalledWith("m-new", expect.objectContaining({ name: "Spanish Latte" }));
    expect(api.putSizes).toHaveBeenLastCalledWith("m-new", expect.anything());
  });
});

/**
 * FDASH-F2 (the Flutter dialog's review S2): a create whose answer is lost may have landed. The dialog
 * waits for the page's re-read, then looks for the item it made (same name and category, created since the
 * attempt began): found, it says so and the retry finishes that item; not there, Save is free again.
 */
describe("New item: a create whose answer is lost (FDASH-F2)", () => {
  const lost = () => Object.assign(new AxiosError("Network Error", "ERR_NETWORK"), { saveUnconfirmed: true });

  beforeEach(() => {
    vi.clearAllMocks();
    api.createMenuItem.mockRejectedValueOnce(lost()).mockResolvedValue({ id: "m-2nd" });
    api.updateMenuItem.mockResolvedValue({ id: "m-lost" });
    api.putSizes.mockResolvedValue({ sizes: [] });
  });

  const fill = async () => {
    await userEvent.type(screen.getByLabelText("Name"), "Spanish Latte");
    const price = screen.getByLabelText(/^Price \(EGP\)$/i);
    await userEvent.clear(price);
    await userEvent.type(price, "95");
  };

  it("found: says it was saved and finishes the item it made, never a second one", async () => {
    api.listMenuItems.mockResolvedValue([
      { id: "m-old", name: "Spanish Latte", category_id: "c-1", created_at: "2020-01-01T00:00:00Z" },
      { id: "m-lost", name: "Spanish Latte", category_id: "c-1", created_at: new Date().toISOString() },
    ]);
    wrap();
    await fill();
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("It was saved."));
    await waitFor(() => expect(api.putSizes).toHaveBeenCalledWith("m-lost", expect.anything()));
    expect(api.createMenuItem).toHaveBeenCalledTimes(1);
    expect(api.updateMenuItem).toHaveBeenCalledWith("m-lost", expect.objectContaining({ name: "Spanish Latte" }));
  });

  it("not there: Save is free again and makes it once", async () => {
    api.listMenuItems.mockResolvedValue([]);
    wrap();
    await fill();
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    await waitFor(() => expect(api.listMenuItems).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: /save/i })).toBeEnabled());
    expect(api.putSizes).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    await waitFor(() => expect(api.putSizes).toHaveBeenCalledWith("m-2nd", expect.anything()));
    expect(api.createMenuItem).toHaveBeenCalledTimes(2);
  });
});
