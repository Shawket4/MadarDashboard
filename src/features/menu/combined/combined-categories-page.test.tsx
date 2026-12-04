/**
 * Menu › Combined categories. The lists are in madar-shared's order (the real
 * wasm runs here, never a stand-in), a combined category with nothing to sell
 * says the till will not show it, and every write sends what the API expects:
 * a reorder names every id of its scope once, a branch hides and shows the
 * organisation's, and a branch's own are made and ordered with its id.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ORG = "org-1";
const ALL_CAPS = ["menu.categories.read", "menu.categories.create", "menu.categories.edit", "menu.categories.delete"];

let scopeBranch: string | null = null;
/** What the person holds in general, and at the branch the page is on. */
let caps: string[] = ALL_CAPS;
let capsHere: string[] = ALL_CAPS;

vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => ORG }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: scopeBranch, isAllBranches: !scopeBranch }) }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  const me = (capabilities: string[]) => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: ["org_admin"], capabilities, ask_manager: [], limits: {} });
  return { ...real, useAuthz: () => me(caps), useAuthzAt: (branchId: string | null) => (branchId ? me(capsHere) : real.authzFrom(null)) };
});
const confirm = vi.fn(async (_opts: unknown) => true);
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => confirm }));

const row = (over: Record<string, unknown>) => ({
  org_id: ORG,
  branch_id: null,
  name_translations: {},
  display_order: 0,
  image_catalog_key: null,
  category_ids: [],
  hidden_branch_ids: [],
  created_at: "2026-12-04T08:00:00Z",
  updated_at: "2026-12-04T08:00:00Z",
  ...over,
});
// As `GET /combined-categories` answers: every scope, in no useful order.
const COMBINED = [
  row({ id: "k-desserts", name: "Desserts", display_order: 1, category_ids: ["cakes"], hidden_branch_ids: ["zamalek"] }),
  row({ id: "k-zamalek-2", name: "Zamalek breakfast", branch_id: "zamalek", display_order: 1, category_ids: ["cakes", "tea"] }),
  row({ id: "k-zamalek", name: "Zamalek specials", branch_id: "zamalek", category_ids: ["tea"] }),
  row({ id: "k-drinks", name: "Drinks", name_translations: { ar: "مشروبات" }, category_ids: ["hot", "iced", "tea"] }),
  row({ id: "k-maadi", name: "Maadi breakfast", branch_id: "maadi", category_ids: ["cakes"] }),
  row({ id: "k-empty", name: "Seasonal", display_order: 2, category_ids: ["off"] }),
];
const cat = (id: string, name: string, over: Record<string, unknown> = {}) => ({
  id, org_id: ORG, name, name_translations: {}, is_active: true, deleted_at: null, display_order: 0, resolved_image: { source: "none" }, ...over,
});
const CATEGORIES = [
  cat("hot", "Hot coffee", { name_translations: { ar: "قهوة ساخنة" } }),
  cat("iced", "Iced coffee", { display_order: 1 }),
  cat("tea", "Tea", { display_order: 2 }),
  cat("cakes", "Cakes", { display_order: 3 }),
  cat("off", "Old menu", { display_order: 4, is_active: false }),
];
const item = (id: string, category_id: string, over: Record<string, unknown> = {}) => ({ id, category_id, is_active: true, deleted_at: null, ...over });
const ITEMS = [item("latte", "hot"), item("espresso", "hot"), item("cold-brew", "iced", { is_active: false }), item("mint-tea", "tea"), item("cheesecake", "cakes"), item("fossil", "off")];
const BRANCHES = [
  { id: "zamalek", name: "Zamalek" },
  { id: "maadi", name: "Maadi" },
];
const KINDS = [
  { key: "drinks", name: "Drinks", name_translations: {}, image_url: "https://api.test/category-images/drinks.svg?v=1" },
  { key: "desserts", name: "Desserts", name_translations: {}, image_url: "https://api.test/category-images/desserts.svg?v=1" },
];

let combinedQuery: Record<string, unknown> = {};
const refetch = vi.fn();
const reorder = vi.fn();
const hide = vi.fn();
const show = vi.fn();
const create = vi.fn();
const update = vi.fn();
const deleteCombinedCategory = vi.fn(async (_id: string) => undefined);
const invalidateCombined = vi.fn(async () => {});

vi.mock("@/data/api/generated/api", () => ({
  useListCombinedCategories: () => ({ data: COMBINED, isLoading: false, isError: false, refetch, ...combinedQuery }),
  useListCategories: () => ({ data: CATEGORIES, isLoading: false, isError: false, refetch }),
  useListMenuItems: () => ({ data: ITEMS, isLoading: false, isError: false, refetch }),
  useListCategoryImages: () => ({ data: { version: 1, kinds: KINDS }, isLoading: false }),
  useListBranches: () => ({ data: BRANCHES }),
  useReorderCombinedCategories: () => ({ mutate: reorder, isPending: false }),
  useHideCombinedCategory: () => ({ mutate: hide, isPending: false }),
  useShowCombinedCategory: () => ({ mutate: show, isPending: false }),
  useCreateCombinedCategory: () => ({ mutate: create, isPending: false }),
  useUpdateCombinedCategory: () => ({ mutate: update, isPending: false }),
  deleteCombinedCategory: (id: string) => deleteCombinedCategory(id),
}));
vi.mock("./queries", () => ({
  combinedListParams: (orgId: string | null) => ({ org_id: orgId ?? "" }),
  invalidateCombined: () => invalidateCombined(),
  setCombinedList: vi.fn(),
}));

const { toast } = await import("@/components/ui/toast");
const i18n = (await import("@/i18n")).default;
const { CombinedCategoriesPage } = await import("./combined-categories-page");

const rowIds = (within_: HTMLElement) =>
  Array.from(within_.querySelectorAll<HTMLElement>('[data-testid^="combined-row-"]')).map((el) => el.dataset.testid!.replace("combined-row-", ""));

beforeEach(async () => {
  vi.clearAllMocks();
  scopeBranch = null;
  caps = ALL_CAPS;
  capsHere = ALL_CAPS;
  combinedQuery = {};
  await i18n.changeLanguage("en");
});

describe("the organisation's setup (All branches)", () => {
  it("lists the organisation's own in the rule's order, and never a branch's own", () => {
    render(<CombinedCategoriesPage />);
    const page = screen.getByTestId("combined-categories-page");
    expect(page).toHaveAttribute("data-scope", "organisation");
    expect(rowIds(screen.getByTestId("combined-org-list"))).toEqual(["k-drinks", "k-desserts", "k-empty"]);
    expect(rowIds(page)).not.toEqual(expect.arrayContaining(["k-zamalek", "k-maadi"]));
    // It says what it is, and that only the POS shows it.
    expect(screen.getByText(/It shows only on the POS\. The menu, receipts and reports do not change\./)).toBeInTheDocument();
  });

  it("says what the till opens for each, from the rule's sections", () => {
    render(<CombinedCategoriesPage />);
    // Iced coffee's only item is off, so the till leaves that section out.
    expect(screen.getByTestId("combined-till-line-k-drinks")).toHaveTextContent("On the till: 3 items in 2 categories");
    expect(screen.getByTestId("combined-till-line-k-desserts")).toHaveTextContent("On the till: 1 item in 1 category");
    // Its member categories, in the manager's order.
    const chips = within(screen.getByTestId("combined-row-k-drinks")).getAllByRole("listitem").map((li) => li.textContent);
    expect(chips).toEqual(["Hot coffee", "Iced coffee", "Tea"]);
  });

  it("flags one the till will not show, and says why", () => {
    render(<CombinedCategoriesPage />);
    expect(within(screen.getByTestId("combined-not-shown-k-empty")).getByText("Not shown on the till")).toBeInTheDocument();
    expect(screen.getByTestId("combined-till-line-k-empty")).toHaveTextContent("Its categories have nothing on sale.");
    expect(within(screen.getByTestId("combined-row-k-empty")).getByText("Old menu (off)")).toBeInTheDocument();
    expect(screen.queryByTestId("combined-not-shown-k-drinks")).not.toBeInTheDocument();
    expect(screen.queryByTestId("combined-not-shown-k-desserts")).not.toBeInTheDocument();
  });

  it("says how many branches hide one", () => {
    render(<CombinedCategoriesPage />);
    expect(screen.getByTestId("combined-hidden-count-k-desserts")).toHaveTextContent("Hidden at 1 branch");
    expect(screen.queryByTestId("combined-hidden-count-k-drinks")).not.toBeInTheDocument();
  });

  it("draws the rule's picture: the catalogue's art for a matched name, the first letter where there is none", () => {
    render(<CombinedCategoriesPage />);
    const art = within(screen.getByTestId("combined-row-k-drinks")).getByTestId("category-picture-art");
    expect(art.style.maskImage).toContain("/category-images/drinks.svg");
    expect(within(screen.getByTestId("combined-row-k-empty")).getByTestId("combined-picture-monogram")).toHaveTextContent("S");
  });

  it("names each for the reader", async () => {
    await i18n.changeLanguage("ar");
    render(<CombinedCategoriesPage />);
    expect(screen.getByTestId("combined-name-k-drinks")).toHaveTextContent("مشروبات");
    expect(within(screen.getByTestId("combined-row-k-drinks")).getByText("قهوة ساخنة")).toBeInTheDocument();
  });

  it("reorders with every id of the organisation's list, once each, and no branch", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-move-down-k-drinks"));
    expect(reorder).toHaveBeenCalledTimes(1);
    expect(reorder).toHaveBeenCalledWith({ data: { org_id: ORG, ordered_ids: ["k-desserts", "k-drinks", "k-empty"] } });
    // The rows moved at once.
    expect(rowIds(screen.getByTestId("combined-org-list"))).toEqual(["k-desserts", "k-drinks", "k-empty"]);
    expect(screen.getByTestId("combined-move-up-k-desserts")).toBeDisabled();
    expect(screen.getByTestId("combined-move-down-k-empty")).toBeDisabled();
  });

  it("deletes after a confirmation that says what stays", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-delete-k-desserts"));
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ title: "Delete Desserts?", destructive: true }));
    await waitFor(() => expect(deleteCombinedCategory).toHaveBeenCalledWith("k-desserts"));
    await waitFor(() => expect(invalidateCombined).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalled();
  });

  it("does not delete when the confirmation is turned down", async () => {
    confirm.mockResolvedValueOnce(false);
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-delete-k-desserts"));
    expect(deleteCombinedCategory).not.toHaveBeenCalled();
  });

  it("creates one for the whole organisation: no branch in the body", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-add"));
    await user.type(await screen.findByTestId("combined-field-name"), "Breakfast");
    await user.click(screen.getByTestId("combined-member-add-cakes"));
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith({ data: { org_id: ORG, name: "Breakfast", name_translations: undefined, category_ids: ["cakes"], image_catalog_key: null } });
    expect(create.mock.calls[0][0].data).not.toHaveProperty("branch_id");
  });

  it("opens the editor on the row's combined category", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-edit-k-drinks"));
    expect(await screen.findByTestId("combined-field-name")).toHaveValue("Drinks");
    expect(screen.getByTestId("combined-field-name-ar")).toHaveValue("مشروبات");
  });

  it("offers no write to someone who may only read", () => {
    caps = ["menu.categories.read"];
    render(<CombinedCategoriesPage />);
    expect(rowIds(screen.getByTestId("combined-org-list"))).toEqual(["k-drinks", "k-desserts", "k-empty"]);
    expect(screen.queryByTestId("combined-add")).not.toBeInTheDocument();
    expect(screen.queryByTestId("combined-edit-k-drinks")).not.toBeInTheDocument();
    expect(screen.queryByTestId("combined-delete-k-drinks")).not.toBeInTheDocument();
    expect(screen.queryByTestId("combined-move-down-k-drinks")).not.toBeInTheDocument();
  });

  it("shows the explanation and the add button when there is none yet", () => {
    combinedQuery = { data: [] };
    render(<CombinedCategoriesPage />);
    expect(screen.getByText("No combined categories yet")).toBeInTheDocument();
    expect(screen.getByTestId("combined-add-empty")).toBeInTheDocument();
  });

  it("shows a loading state, then a failed load with a way to retry", async () => {
    combinedQuery = { data: undefined, isLoading: true };
    const { unmount } = render(<CombinedCategoriesPage />);
    expect(screen.getByTestId("combined-loading")).toBeInTheDocument();
    expect(screen.queryByTestId("combined-add")).not.toBeInTheDocument();
    unmount();

    combinedQuery = { data: undefined, isError: true, error: new Error("offline") };
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load the combined categories");
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalled();
  });
});

describe("a branch's setup", () => {
  beforeEach(() => {
    scopeBranch = "zamalek";
  });

  it("lists the organisation's and the branch's own apart, and never another branch's", () => {
    render(<CombinedCategoriesPage />);
    const page = screen.getByTestId("combined-categories-page");
    expect(page).toHaveAttribute("data-scope", "branch");
    expect(rowIds(screen.getByTestId("combined-branch-org-list"))).toEqual(["k-drinks", "k-desserts", "k-empty"]);
    expect(rowIds(screen.getByTestId("combined-branch-own-list"))).toEqual(["k-zamalek", "k-zamalek-2"]);
    expect(rowIds(page)).not.toContain("k-maadi");
    expect(screen.getByText("Only at Zamalek")).toBeInTheDocument();
    expect(screen.getByText("On the till, the organisation's come first, then this branch's own.")).toBeInTheDocument();
    expect(screen.getByText(/These are edited under All branches\./)).toBeInTheDocument();
  });

  it("shows which of the organisation's the branch hides, read-only otherwise", () => {
    render(<CombinedCategoriesPage />);
    expect(screen.getByTestId("combined-show-switch-k-drinks")).toBeChecked();
    expect(screen.getByTestId("combined-show-switch-k-desserts")).not.toBeChecked();
    // One the branch hides still says what it would open; hiding is not "nothing to sell".
    expect(screen.queryByTestId("combined-not-shown-k-desserts")).not.toBeInTheDocument();
    expect(screen.getByTestId("combined-not-shown-k-empty")).toBeInTheDocument();
    const organisations = screen.getByTestId("combined-branch-org-list");
    expect(within(organisations).queryByTestId("combined-edit-k-drinks")).not.toBeInTheDocument();
    expect(within(organisations).queryByTestId("combined-delete-k-drinks")).not.toBeInTheDocument();
    expect(within(organisations).queryByTestId("combined-move-down-k-drinks")).not.toBeInTheDocument();
  });

  it("hides one of the organisation's at this branch", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-show-switch-k-drinks"));
    expect(hide).toHaveBeenCalledWith({ id: "k-drinks", branchId: "zamalek" });
    expect(show).not.toHaveBeenCalled();
  });

  it("shows a hidden one again", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-show-switch-k-desserts"));
    expect(show).toHaveBeenCalledWith({ id: "k-desserts", branchId: "zamalek" });
    expect(hide).not.toHaveBeenCalled();
  });

  it("reorders the branch's own with the branch's id and only its own ids", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-move-down-k-zamalek"));
    expect(reorder).toHaveBeenCalledWith({ data: { org_id: ORG, branch_id: "zamalek", ordered_ids: ["k-zamalek-2", "k-zamalek"] } });
  });

  it("creates the branch's own with the branch's id", async () => {
    const user = userEvent.setup();
    render(<CombinedCategoriesPage />);
    await user.click(screen.getByTestId("combined-add"));
    await user.type(await screen.findByTestId("combined-field-name"), "Late night");
    await user.click(screen.getByTestId("combined-member-add-tea"));
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith({
      data: { org_id: ORG, branch_id: "zamalek", name: "Late night", name_translations: undefined, category_ids: ["tea"], image_catalog_key: null },
    });
  });

  it("gates the branch's writes by what the person holds at that branch", () => {
    capsHere = ["menu.categories.read"];
    render(<CombinedCategoriesPage />);
    expect(screen.getByTestId("combined-show-switch-k-drinks")).toBeDisabled();
    expect(screen.queryByTestId("combined-add")).not.toBeInTheDocument();
    expect(screen.queryByTestId("combined-edit-k-zamalek")).not.toBeInTheDocument();
    expect(screen.queryByTestId("combined-delete-k-zamalek")).not.toBeInTheDocument();
  });

  it("says so when the branch has none of its own", () => {
    scopeBranch = "heliopolis";
    render(<CombinedCategoriesPage />);
    expect(rowIds(screen.getByTestId("combined-branch-org-list"))).toEqual(["k-drinks", "k-desserts", "k-empty"]);
    expect(screen.getByText("This branch has none of its own")).toBeInTheDocument();
    expect(screen.getByTestId("combined-add-empty")).toBeInTheDocument();
  });
});
