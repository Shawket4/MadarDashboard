/**
 * Renaming a size keeps its recipe (sweep WEB-16).
 *
 * `putSizes` upserts by LABEL: a renamed size is a new row (no recipe) and the
 * old one is deleted with its recipe, or deactivated when it has sales. The
 * save skipped the recipe write for a block that had an id and an unchanged
 * recipe, so "Add size" on a one-price item (its `one_size` block is renamed)
 * or "Small" → "S" left the size with no recipe while the page said "Changes
 * saved": the item stopped deducting stock.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Dispatch, SetStateAction } from "react";
import { describe, expect, it, vi } from "vitest";

import type { SizeBlockDraft } from "./util";

vi.mock("../choices/use-choices-api", () => ({ useChoicesApiAvailable: () => false }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  const caps = ["recipes.read", "recipes.edit", "menu.items.read", "menu.items.edit"];
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: true, platform: false, role_kinds: ["org_admin"], capabilities: caps as never, ask_manager: [], limits: {} }) };
});
vi.mock("@tanstack/react-router", () => ({
  Link: (p: { children: React.ReactNode }) => <a>{p.children}</a>,
  useNavigate: () => vi.fn(),
  getRouteApi: () => ({ useParams: () => ({ itemId: "m-1" }), useSearch: () => ({ tab: undefined }) }),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/hooks/use-plan", async () => ({
  ...(await vi.importActual<typeof import("@/hooks/use-plan")>("@/hooks/use-plan")),
  useHasFeature: () => true,
}));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn().mockResolvedValue(false) }));
vi.mock("../util", () => ({ invalidateCatalog: vi.fn() }));
// The grid, reduced to the two moves under test: rename a size, add a size.
vi.mock("../recipe/recipe-grid", () => ({
  RecipeGrid: ({ blocks, setBlocks }: { blocks: SizeBlockDraft[]; setBlocks: Dispatch<SetStateAction<SizeBlockDraft[]>> }) => (
    <div>
      <button type="button" onClick={() => setBlocks((p) => p.map((b, i) => (i === 0 ? { ...b, label: "S" } : b)))}>
        Rename first size
      </button>
      <button type="button" onClick={() => setBlocks((p) => p.map((b, i) => (i === 0 ? { ...b, label: b.seededLabel ?? b.label } : b)))}>
        Rename first size back
      </button>
      <button
        type="button"
        onClick={() =>
          setBlocks((p) => [
            ...p.map((b) => (b.label === "one_size" ? { ...b, label: "Small" } : b)),
            { key: "new-1", label: "Large", price: "60", seededLabel: null, seededPrice: null, serverCost: null, baseId: null, lines: [] },
          ])
        }
      >
        Add a size
      </button>
      <span data-testid="labels">{blocks.map((b) => b.label).join(",")}</span>
    </div>
  ),
}));
vi.mock("./section-steps", () => ({ SectionSteps: () => null }));
vi.mock("./section-modifiers", () => ({ SectionModifiers: () => null }));
vi.mock("./section-options", () => ({ SectionOptions: () => null }));
vi.mock("./preview/preview-panel", () => ({ PreviewPanel: () => null }));
vi.mock("./section-meal", () => ({ SectionMeal: () => null }));
vi.mock("../recipe/base-picker", () => ({ BasePicker: () => null }));

const putSizes = vi.fn();
const putSizeRecipe = vi.fn().mockResolvedValue({});
let studio: Record<string, unknown> = {};
vi.mock("@/data/api/generated/api", () => ({
  getGetRecipeLinkQueryKey: (id: string) => ["link", id],
  getGetStudioQueryKey: (id: string) => ["studio", id],
  getGetItemCostQueryKey: (id: string) => ["cost", id],
  useListBases: () => ({ data: [] }),
  useGetRecipeLink: () => ({ data: undefined }),
  useGetStudio: () => ({ data: studio, isLoading: false, isError: false }),
  useListCatalog: () => ({ data: [] }),
  useListStepPresets: () => ({ data: undefined }),
  useListCategories: () => ({ data: [] }),
  duplicateItem: vi.fn(),
  getGetMenuItemQueryOptions: (id: string) => ({ queryKey: ["item", id], queryFn: vi.fn() }),
  putItemOptions: vi.fn(),
  putModifierGroups: vi.fn(),
  putRecipeSteps: vi.fn(),
  putSizeRecipe: (...a: unknown[]) => putSizeRecipe(...a),
  putSizes: (...a: unknown[]) => putSizes(...a),
  updateMenuItem: vi.fn(),
  uploadMenuItemImage: vi.fn(),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { MenuStudioPage } = await import("./menu-studio-page");

const milk = { ingredient_id: "milk", quantity: "200", usable_quantity: "200", unit: "ml", source: "own" };
const size = (id: string, label: string, sort: number) => ({
  id, label, price: 5000, sort, is_active: true, cost_piastres: 800, cost_incomplete: false, base_id: null, recipe: [milk],
});
const studioWith = (sizes: unknown[]) => ({
  id: "m-1", org_id: "org-1", name: "Latte", name_translations: null, description: null, category_id: null,
  is_active: true, availability: {}, catalog_revision: 1, modifier_groups: [], options: [], recipe_steps: [],
  image_url: null, image: null, sizes,
});

function mount() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MenuStudioPage />
    </QueryClientProvider>,
  );
}
const save = async () => userEvent.click((await screen.findAllByRole("button", { name: /^Save/ }))[0]);

describe("Menu Studio: a renamed size keeps its recipe", () => {
  it("Small → S: the recipe is written to the size the server now calls S", async () => {
    studio = studioWith([size("sz-small", "Small", 0)]);
    putSizes.mockReset().mockResolvedValue({ ...studio, sizes: [{ ...size("sz-s", "S", 0), recipe: [] }] });
    putSizeRecipe.mockClear();
    mount();
    await userEvent.click(screen.getByRole("button", { name: "Rename first size" }));
    await save();
    await waitFor(() => expect(putSizes).toHaveBeenCalled());
    await waitFor(() =>
      expect(putSizeRecipe).toHaveBeenCalledWith("sz-s", { lines: [{ ingredient_id: "milk", quantity: 200, unit: "ml" }] }),
    );
    expect(putSizeRecipe).not.toHaveBeenCalledWith("sz-small", expect.anything());
  });

  it("Add size on a one-price item: the price row's recipe goes to the size it became", async () => {
    studio = studioWith([size("sz-one", "one_size", 0)]);
    putSizes.mockReset().mockResolvedValue({
      ...studio,
      sizes: [{ ...size("sz-small", "Small", 0), recipe: [] }, { ...size("sz-large", "Large", 1), recipe: [] }],
    });
    putSizeRecipe.mockClear();
    mount();
    await userEvent.click(screen.getByRole("button", { name: "Add a size" }));
    await save();
    await waitFor(() =>
      expect(putSizeRecipe).toHaveBeenCalledWith("sz-small", { lines: [{ ingredient_id: "milk", quantity: 200, unit: "ml" }] }),
    );
  });

  // Review S1: the recipe write follows the ROW. A recipe write that fails
  // after a rename leaves the page with it to save, and renaming back (a new
  // row again) writes it too.
  it("a failed recipe write after a rename stays unsaved; Save writes it again", async () => {
    studio = studioWith([size("sz-small", "Small", 0)]);
    putSizes.mockReset().mockResolvedValue({ ...studio, sizes: [{ ...size("sz-s", "S", 0), recipe: [] }] });
    putSizeRecipe.mockReset().mockRejectedValueOnce(new Error("refused")).mockResolvedValue({});
    mount();
    await userEvent.click(screen.getByRole("button", { name: "Rename first size" }));
    await save();
    await waitFor(() => expect(putSizeRecipe).toHaveBeenCalledTimes(1));
    // Still something to save: the recipe of S.
    await save();
    await waitFor(() => expect(putSizeRecipe).toHaveBeenCalledTimes(2));
    expect(putSizeRecipe).toHaveBeenLastCalledWith("sz-s", { lines: [{ ingredient_id: "milk", quantity: 200, unit: "ml" }] });
  });

  it("renaming back after a failed recipe write writes the recipe to the row the server made", async () => {
    studio = studioWith([size("sz-small", "Small", 0)]);
    putSizes
      .mockReset()
      .mockResolvedValueOnce({ ...studio, sizes: [{ ...size("sz-s", "S", 0), recipe: [] }] })
      .mockResolvedValue({ ...studio, sizes: [{ ...size("sz-small-2", "Small", 0), recipe: [] }] });
    putSizeRecipe.mockReset().mockRejectedValueOnce(new Error("refused")).mockResolvedValue({});
    mount();
    await userEvent.click(screen.getByRole("button", { name: "Rename first size" }));
    await save();
    await waitFor(() => expect(putSizeRecipe).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole("button", { name: "Rename first size back" }));
    await save();
    await waitFor(() =>
      expect(putSizeRecipe).toHaveBeenLastCalledWith("sz-small-2", { lines: [{ ingredient_id: "milk", quantity: 200, unit: "ml" }] }),
    );
  });
});
