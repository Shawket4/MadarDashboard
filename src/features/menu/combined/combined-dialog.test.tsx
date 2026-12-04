/**
 * The add / edit dialog of a combined category: what it sends (the whole
 * ordered member list, the picture as a key or as null for automatic, the
 * Arabic name), what it refuses before the server does, and the preview of
 * what the till will open, worked out by madar-shared's rule (the real wasm)
 * over the form as it stands.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ORG = "org-1";

const cat = (id: string, name: string, over: Record<string, unknown> = {}) => ({
  id, org_id: ORG, name, name_translations: {}, is_active: true, deleted_at: null, display_order: 0, resolved_image: { source: "none" }, ...over,
});
const CATEGORIES = [
  cat("hot", "Hot coffee", { name_translations: { ar: "قهوة ساخنة" } }),
  cat("iced", "Iced coffee", { display_order: 1 }),
  cat("tea", "Tea", { display_order: 2 }),
  cat("cakes", "Cakes", { display_order: 3, resolved_image: { source: "item", url: "https://api.test/assets/cake.webp" } }),
  cat("off", "Old menu", { display_order: 4, is_active: false }),
];
const item = (id: string, category_id: string, over: Record<string, unknown> = {}) => ({ id, category_id, is_active: true, deleted_at: null, ...over });
const ITEMS = [item("latte", "hot"), item("espresso", "hot"), item("cold-brew", "iced", { is_active: false }), item("mint-tea", "tea"), item("cheesecake", "cakes"), item("fossil", "off")];
const KINDS = [
  { key: "drinks", name: "Drinks", name_translations: { ar: "مشروبات" }, image_url: "https://api.test/category-images/drinks.svg?v=1" },
  { key: "desserts", name: "Desserts", name_translations: { ar: "حلويات" }, image_url: "https://api.test/category-images/desserts.svg?v=1" },
];
const DRINKS = {
  id: "k-drinks",
  org_id: ORG,
  branch_id: null,
  name: "Drinks",
  name_translations: { en: "Drinks", ar: "مشروبات" },
  display_order: 0,
  image_catalog_key: null,
  category_ids: ["hot", "iced", "tea"],
  hidden_branch_ids: [],
  created_at: "2026-12-04T08:00:00Z",
  updated_at: "2026-12-04T08:00:00Z",
};

const create = vi.fn();
const update = vi.fn();
/** What the server says to the next save: nothing (it succeeds) or a refusal. */
let refusal: unknown = null;
const invalidateCombined = vi.fn(async () => {});

type Options = { mutation?: { onSuccess?: (out: unknown) => void; onError?: (e: unknown) => void } };
const mutation = (spy: (vars: unknown) => void) => (options?: Options) => ({
  isPending: false,
  mutate: (vars: unknown) => {
    spy(vars);
    if (refusal) options?.mutation?.onError?.(refusal);
    else options?.mutation?.onSuccess?.({});
  },
});

vi.mock("@/data/api/generated/api", () => ({
  useCreateCombinedCategory: mutation((v) => create(v)),
  useUpdateCombinedCategory: mutation((v) => update(v)),
  useListCategoryImages: () => ({ data: { version: 1, kinds: KINDS }, isLoading: false }),
}));
vi.mock("./queries", () => ({ invalidateCombined: () => invalidateCombined() }));

const { toast } = await import("@/components/ui/toast");
const i18n = (await import("@/i18n")).default;
const { CombinedDialog } = await import("./combined-dialog");

const onOpenChange = vi.fn();
const open = (props: { combined?: unknown; branchId?: string | null } = {}) =>
  render(
    <CombinedDialog
      orgId={ORG}
      branchId={props.branchId ?? null}
      combined={(props.combined ?? null) as never}
      open
      onOpenChange={onOpenChange}
      categories={CATEGORIES as never}
      items={ITEMS as never}
      kinds={KINDS as never}
    />,
  );

const members = () =>
  Array.from(screen.getByTestId("combined-field-members").querySelectorAll<HTMLElement>('[data-testid^="combined-member-"]'))
    .map((el) => el.dataset.testid!)
    .filter((id) => !/-(remove|move|add)-/.test(id))
    .map((id) => id.replace("combined-member-", ""));

beforeEach(async () => {
  vi.clearAllMocks();
  refusal = null;
  await i18n.changeLanguage("en");
});

describe("adding", () => {
  it("sends the name, the Arabic name and the members in the order they were put", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByTestId("combined-field-name"), "  Drinks ");
    await user.type(screen.getByTestId("combined-field-name-ar"), "مشروبات");
    await user.click(screen.getByTestId("combined-member-add-tea"));
    await user.click(screen.getByTestId("combined-member-add-hot"));
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith({
      data: { org_id: ORG, name: "Drinks", name_translations: { ar: "مشروبات" }, category_ids: ["tea", "hot"], image_catalog_key: null },
    });
    // Saved: it says so, refreshes the list and closes.
    expect(toast.success).toHaveBeenCalled();
    expect(invalidateCombined).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("makes a branch's own when it is opened for a branch", async () => {
    const user = userEvent.setup();
    open({ branchId: "zamalek" });
    await user.type(screen.getByTestId("combined-field-name"), "Late night");
    await user.click(screen.getByTestId("combined-member-add-tea"));
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toEqual({
      data: { org_id: ORG, branch_id: "zamalek", name: "Late night", name_translations: undefined, category_ids: ["tea"], image_catalog_key: null },
    });
  });

  it("refuses a missing name and an empty member list before the server does", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByTestId("combined-save"));
    expect(await screen.findByText("This field is required")).toBeInTheDocument();
    expect(screen.getByText("Pick at least one category")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
    // The complaint goes as soon as it is put right.
    await user.click(screen.getByTestId("combined-member-add-tea"));
    await waitFor(() => expect(screen.queryByText("Pick at least one category")).not.toBeInTheDocument());
  });

  it("offers every category of the menu in the POS's order, an inactive one marked as such", () => {
    open();
    const offered = within(screen.getByTestId("combined-field-addable")).getAllByRole("button").map((b) => b.textContent);
    expect(offered).toEqual(["Hot coffee", "Iced coffee", "Tea", "Cakes", "Old menu (off)"]);
  });

  it("says the server's refusal and stays open", async () => {
    refusal = { response: { status: 422, data: { code: "COMBINED_CATEGORY_TOO_MANY", error: "An organization holds at most 200 combined categories" } } };
    const user = userEvent.setup();
    open();
    await user.type(screen.getByTestId("combined-field-name"), "One more");
    await user.click(screen.getByTestId("combined-member-add-tea"));
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(invalidateCombined).not.toHaveBeenCalled();
  });
});

describe("editing", () => {
  it("opens on what is stored", () => {
    open({ combined: DRINKS });
    expect(screen.getByTestId("combined-field-name")).toHaveValue("Drinks");
    expect(screen.getByTestId("combined-field-name-ar")).toHaveValue("مشروبات");
    expect(members()).toEqual(["hot", "iced", "tea"]);
    expect(screen.getByTestId("combined-picture-state")).toHaveTextContent("Automatic");
  });

  it("sends the whole member list in its new order, not a difference", async () => {
    const user = userEvent.setup();
    open({ combined: DRINKS });
    await user.click(screen.getByTestId("combined-member-move-up-tea"));
    await user.click(screen.getByTestId("combined-member-move-up-tea"));
    await user.click(screen.getByTestId("combined-member-remove-iced"));
    await user.click(screen.getByTestId("combined-member-add-cakes"));
    expect(members()).toEqual(["tea", "hot", "cakes"]);
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update).toHaveBeenCalledWith({
      id: "k-drinks",
      data: { name: "Drinks", name_translations: { ar: "مشروبات" }, category_ids: ["tea", "hot", "cakes"], image_catalog_key: null },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("clears the Arabic name when it is emptied", async () => {
    const user = userEvent.setup();
    open({ combined: DRINKS });
    await user.clear(screen.getByTestId("combined-field-name-ar"));
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0].data.name_translations).toEqual({});
  });

  it("sends a picture picked from the catalogue as its key", async () => {
    const user = userEvent.setup();
    open({ combined: DRINKS });
    await user.click(screen.getByTestId("combined-picture-choose"));
    await user.click(screen.getByRole("option", { name: "Desserts" }));
    expect(screen.getByTestId("combined-picture-state")).toHaveTextContent("Chosen by you");
    // The pick is drawn at once, by the rule's answer.
    expect(within(screen.getByTestId("combined-dialog")).getAllByTestId("category-picture-art")[0].style.maskImage).toContain("/category-images/desserts.svg");
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0].data.image_catalog_key).toBe("desserts");
  });

  it("sends null to go back to an automatic picture", async () => {
    const user = userEvent.setup();
    open({ combined: { ...DRINKS, image_catalog_key: "desserts" } });
    expect(screen.getByTestId("combined-picture-state")).toHaveTextContent("Chosen by you");
    await user.click(screen.getByTestId("combined-picture-automatic"));
    expect(screen.getByTestId("combined-picture-state")).toHaveTextContent("Automatic");
    expect(screen.queryByTestId("combined-picture-automatic")).not.toBeInTheDocument();
    await user.click(screen.getByTestId("combined-save"));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0].data.image_catalog_key).toBeNull();
  });
});

describe("the preview of what the till opens", () => {
  it("lists the sections the rule keeps, with their item counts, as the members change", async () => {
    const user = userEvent.setup();
    open({ combined: DRINKS });
    const preview = screen.getByTestId("combined-preview");
    expect(within(preview).getByTestId("combined-preview-name")).toHaveTextContent("Drinks");
    // Iced coffee has nothing on sale: no section, and its row says the till leaves it out.
    expect(within(preview).getByTestId("combined-preview-section-hot")).toHaveTextContent("Hot coffee2 items");
    expect(within(preview).getByTestId("combined-preview-section-tea")).toHaveTextContent("Tea1 item");
    expect(within(preview).queryByTestId("combined-preview-section-iced")).not.toBeInTheDocument();
    expect(screen.getByTestId("combined-member-iced")).toHaveTextContent("Nothing on sale: the till leaves it out");

    await user.click(screen.getByTestId("combined-member-add-cakes"));
    expect(within(preview).getByTestId("combined-preview-section-cakes")).toHaveTextContent("Cakes1 item");
    // The sections follow the member order.
    await user.click(screen.getByTestId("combined-member-move-up-tea"));
    await user.click(screen.getByTestId("combined-member-move-up-tea"));
    const order = Array.from(preview.querySelectorAll('[data-testid^="combined-preview-section-"]')).map((el) => el.getAttribute("data-testid"));
    expect(order).toEqual(["combined-preview-section-tea", "combined-preview-section-hot", "combined-preview-section-cakes"]);
  });

  it("says the till will not show one whose categories have nothing on sale", async () => {
    const user = userEvent.setup();
    open();
    expect(screen.getByTestId("combined-preview-empty")).toHaveTextContent("Add a category to see what the till will open.");
    await user.click(screen.getByTestId("combined-member-add-off"));
    expect(screen.getByTestId("combined-preview-empty")).toHaveTextContent("The till will not show this yet");
    expect(within(screen.getByTestId("combined-member-off")).getByText("Inactive")).toBeInTheDocument();
  });

  it("names it and its sections for an Arabic reader", async () => {
    await i18n.changeLanguage("ar");
    open({ combined: DRINKS });
    expect(screen.getByTestId("combined-preview-name")).toHaveTextContent("مشروبات");
    expect(screen.getByTestId("combined-preview-section-hot")).toHaveTextContent("قهوة ساخنة");
  });

  it("borrows a member's picture when the name matches nothing in the catalogue", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByTestId("combined-field-name"), "Zzz");
    await user.click(screen.getByTestId("combined-member-add-cakes"));
    expect(within(screen.getByTestId("combined-dialog")).getByTestId("category-picture-photo")).toHaveAttribute("src", "https://api.test/assets/cake.webp");
  });
});
