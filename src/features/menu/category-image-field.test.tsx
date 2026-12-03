/**
 * The picture section of the category editor: which picture a category
 * shows and why, and the three things an owner can do about it (pick one
 * from the built-in library, upload their own, go back to automatic).
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ART = (key: string) => `https://api.test/category-images/${key}.svg?v=1`;

const KINDS = [
  { key: "coffee", name: "Coffee", name_translations: { en: "Coffee", ar: "قهوة" }, image_url: ART("coffee") },
  { key: "hot_drinks", name: "Hot drinks", name_translations: { en: "Hot drinks", ar: "مشروبات ساخنة" }, image_url: ART("hot_drinks") },
  { key: "desserts", name: "Desserts", name_translations: { en: "Desserts", ar: "حلويات" }, image_url: ART("desserts") },
  { key: "ice_cream", name: "Ice cream", name_translations: { en: "Ice cream", ar: "آيس كريم" }, image_url: ART("ice_cream") },
];

const base = { id: "c-1", org_id: "org-1", name: "Hot Drinks", name_translations: {}, image_url: null, is_active: true, display_order: 0 };
const withImage = (resolved_image: Record<string, unknown> | undefined, extra: Record<string, unknown> = {}) => ({ ...base, ...extra, resolved_image });

/** What `GET /categories` answers now: the tests move it as the server would. */
let listed: Record<string, unknown>[] = [];
const setCategoryImage = vi.fn(async (_id: string, _body: { catalog_key: string }) => ({}));
const clearCategoryImage = vi.fn(async (_id: string) => ({}));
const uploadCategoryImage = vi.fn(async (_id: string, _body: { image: File }) => ({ asset_job_id: "job-1", status: "processing", image_url: null }));
const invalidateCatalog = vi.fn(async () => {});
let job: { status: string; error?: string | null } | undefined;

vi.mock("@/data/api/generated/api", () => ({
  useListCategories: () => ({ data: listed }),
  useListCategoryImages: () => ({ data: { version: 1, kinds: KINDS }, isLoading: false }),
  setCategoryImage: (id: string, body: { catalog_key: string }) => setCategoryImage(id, body),
  clearCategoryImage: (id: string) => clearCategoryImage(id),
  uploadCategoryImage: (id: string, body: { image: File }) => uploadCategoryImage(id, body),
}));
vi.mock("@/components/app/asset-image", () => ({
  useAssetJob: (id: string | null) => ({ data: id ? job : undefined }),
}));
vi.mock("./util", async (orig) => ({ ...(await orig<typeof import("./util")>()), invalidateCatalog: () => invalidateCatalog() }));
const toastError = vi.fn();
vi.mock("@/components/ui/toast", () => ({ toast: { error: (m: string) => toastError(m), success: vi.fn() } }));

const i18n = (await import("@/i18n")).default;
const { CategoryImageField } = await import("./category-image-field");

const show = (category: Record<string, unknown>) => {
  listed = [category];
  return render(<CategoryImageField orgId="org-1" category={category as never} />);
};

beforeEach(async () => {
  vi.clearAllMocks();
  job = undefined;
  await i18n.changeLanguage("en");
});

describe("which picture, and why", () => {
  it("says a picture matched from the name was picked automatically, and draws the catalogue art", () => {
    show(withImage({ source: "matched", catalog_key: "hot_drinks", matched_by: "name", url: ART("hot_drinks") }));
    expect(screen.getByText("Picked automatically from the name")).toBeInTheDocument();
    const art = screen.getByTestId("category-picture-art");
    // One-ink art is tinted through a mask, so it follows the theme's ink.
    expect(art.style.maskImage).toContain(ART("hot_drinks"));
    // Nothing to go back to: it is automatic already.
    expect(screen.queryByRole("button", { name: "Back to automatic" })).not.toBeInTheDocument();
  });

  it("says when the items, not the name, picked it", () => {
    show(withImage({ source: "matched", catalog_key: "coffee", matched_by: "items", url: ART("coffee") }));
    expect(screen.getByText("Picked automatically from the items in it")).toBeInTheDocument();
  });

  it("says a borrowed picture is from an item, and shows the photo", () => {
    show(withImage({ source: "item", item_id: "i-1", url: "https://api.test/assets/org/tea.webp?sig=1" }));
    expect(screen.getByText("From an item in this category")).toBeInTheDocument();
    expect(screen.getByTestId("category-picture-photo")).toHaveAttribute("src", "https://api.test/assets/org/tea.webp?sig=1");
    expect(screen.queryByRole("button", { name: "Back to automatic" })).not.toBeInTheDocument();
  });

  it.each([
    ["a library pick", { source: "override_catalog", catalog_key: "desserts", url: ART("desserts") }],
    ["an upload", { source: "override_upload", url: "https://api.test/assets/org/own.webp?sig=1", image_hash: "ab" }],
  ])("says %s was chosen by you, and offers the way back", (_what, image) => {
    show(withImage(image));
    expect(screen.getByText("Chosen by you")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to automatic" })).toBeInTheDocument();
  });

  it.each([
    ["no picture", { source: "none" }],
    ["a server from before the feature", undefined],
    ["a source this build does not know", { source: "hologram", url: "https://api.test/x" }],
  ])("shows no picture for %s", (_what, image) => {
    show(withImage(image));
    expect(screen.getByText("No picture yet")).toBeInTheDocument();
    expect(screen.queryByTestId("category-picture-art")).not.toBeInTheDocument();
    expect(screen.queryByTestId("category-picture-photo")).not.toBeInTheDocument();
    // The three ways to give it one are still there.
    expect(screen.getByRole("button", { name: "Choose from the library" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload your own" })).toBeInTheDocument();
  });

  it("follows the list, not the row the dialog was opened with", () => {
    const opened = withImage({ source: "none" });
    const view = show(opened);
    expect(screen.getByText("No picture yet")).toBeInTheDocument();
    listed = [withImage({ source: "override_catalog", catalog_key: "coffee", url: ART("coffee") })];
    view.rerender(<CategoryImageField orgId="org-1" category={opened as never} />);
    expect(screen.getByText("Chosen by you")).toBeInTheDocument();
  });

  it("says it all in Arabic", async () => {
    await i18n.changeLanguage("ar");
    show(withImage({ source: "matched", catalog_key: "hot_drinks", matched_by: "name", url: ART("hot_drinks") }));
    expect(screen.getByText("اختيرت تلقائيًا من الاسم")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "اختر من المكتبة" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ارفع صورتك" })).toBeInTheDocument();
  });
});

describe("choosing from the library", () => {
  it("lists every kind, searches in both languages, and pins the pick", async () => {
    show(withImage({ source: "matched", catalog_key: "hot_drinks", matched_by: "name", url: ART("hot_drinks") }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Choose from the library" }));
    const grid = screen.getByRole("listbox", { name: "Picture library" });
    expect(within(grid).getAllByRole("option")).toHaveLength(KINDS.length);
    // The one it shows now is marked.
    expect(within(grid).getByRole("option", { name: "Hot drinks" })).toHaveAttribute("aria-selected", "true");

    const search = screen.getByRole("searchbox", { name: "Search pictures" });
    fireEvent.change(search, { target: { value: "  ICE " } });
    expect(within(grid).getAllByRole("option").map((o) => o.textContent)).toEqual(["Ice cream"]);
    // An Arabic word finds the kind while the page is in English.
    fireEvent.change(search, { target: { value: "حلويات" } });
    expect(within(grid).getAllByRole("option").map((o) => o.textContent)).toEqual(["Desserts"]);
    // Hamza and taa marbuta as people type them.
    fireEvent.change(search, { target: { value: "قهوه" } });
    expect(within(grid).getAllByRole("option").map((o) => o.textContent)).toEqual(["Coffee"]);
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("No picture matches")).toBeInTheDocument();

    // (The grid went away while nothing matched: it is a new one now.)
    fireEvent.change(search, { target: { value: "dess" } });
    fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: "Desserts" }));
    await waitFor(() => expect(setCategoryImage).toHaveBeenCalledWith("c-1", { catalog_key: "desserts" }));
    await waitFor(() => expect(invalidateCatalog).toHaveBeenCalled());
    // The library closes once the pick is saved.
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
  });

  it("names the kinds in Arabic on an Arabic page", async () => {
    await i18n.changeLanguage("ar");
    show(withImage({ source: "none" }));
    fireEvent.click(screen.getByRole("button", { name: "اختر من المكتبة" }));
    expect(screen.getByRole("option", { name: "مشروبات ساخنة" })).toBeInTheDocument();
  });

  it("says so when the pick is refused, and keeps the library open", async () => {
    setCategoryImage.mockRejectedValueOnce(new Error("No picture named that"));
    show(withImage({ source: "none" }));
    fireEvent.click(screen.getByRole("button", { name: "Choose from the library" }));
    fireEvent.click(screen.getByRole("option", { name: "Coffee" }));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(invalidateCatalog).not.toHaveBeenCalled();
  });
});

describe("uploading your own", () => {
  const pick = (file: File) => {
    const input = screen.getByTestId("category-picture-file") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
  };

  it("uploads the file, waits for it to be prepared, then reads the category again", async () => {
    const view = show(withImage({ source: "matched", catalog_key: "hot_drinks", matched_by: "name", url: ART("hot_drinks") }));
    const file = new File(["png"], "mine.png", { type: "image/png" });
    pick(file);
    await waitFor(() => expect(uploadCategoryImage).toHaveBeenCalledWith("c-1", { image: file }));
    await waitFor(() => expect(screen.getByText("Your picture is being prepared…")).toBeInTheDocument());
    const before = invalidateCatalog.mock.calls.length;
    job = { status: "done" };
    view.rerender(<CategoryImageField orgId="org-1" category={listed[0] as never} />);
    await waitFor(() => expect(invalidateCatalog.mock.calls.length).toBeGreaterThan(before));
    expect(screen.queryByText("Your picture is being prepared…")).not.toBeInTheDocument();
  });

  it("refuses what is not an image, and what is too large, before sending anything", () => {
    show(withImage({ source: "none" }));
    pick(new File(["x"], "menu.pdf", { type: "application/pdf" }));
    expect(screen.getByText("Selected file must be an image")).toBeInTheDocument();
    const big = new File(["x"], "big.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 6 * 1024 * 1024 });
    pick(big);
    expect(screen.getByText("Image size exceeds 5MB limit")).toBeInTheDocument();
    expect(uploadCategoryImage).not.toHaveBeenCalled();
  });

  it("says so when the picture could not be prepared", async () => {
    const view = show(withImage({ source: "none" }));
    pick(new File(["png"], "mine.png", { type: "image/png" }));
    await waitFor(() => expect(uploadCategoryImage).toHaveBeenCalled());
    job = { status: "failed", error: null };
    view.rerender(<CategoryImageField orgId="org-1" category={listed[0] as never} />);
    await waitFor(() => expect(screen.getByText("The image could not be processed")).toBeInTheDocument());
  });

  it("says so when the server refuses the upload", async () => {
    uploadCategoryImage.mockRejectedValueOnce(new Error("File too large (max 20 MB raw)"));
    show(withImage({ source: "none" }));
    pick(new File(["png"], "mine.png", { type: "image/png" }));
    await waitFor(() => expect(screen.getByText("File too large (max 20 MB raw)")).toBeInTheDocument());
  });
});

describe("back to automatic", () => {
  it("clears the choice and reads the category again", async () => {
    show(withImage({ source: "override_catalog", catalog_key: "desserts", url: ART("desserts") }, { image_catalog_key: "desserts" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to automatic" }));
    await waitFor(() => expect(clearCategoryImage).toHaveBeenCalledWith("c-1"));
    await waitFor(() => expect(invalidateCatalog).toHaveBeenCalled());
  });
});
