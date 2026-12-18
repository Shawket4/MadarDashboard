/**
 * The card designer: template pick, keyboard move/resize on the grid, the
 * crate's problems shown, colours locked without custom branding, publish
 * behind a confirm, the capability gates (read, design), and the
 * "rewards by madar" switch.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CardDesign, CardDesignView } from "@/data/api/generated/models";
import { cardRulesNow } from "@/lib/rules/card";

const put = vi.fn().mockResolvedValue({});
const publish = vi.fn().mockResolvedValue({});
const unpublish = vi.fn().mockResolvedValue({});
const endorse = vi.fn(({ data }: { data: { shown: boolean } }) => Promise.resolve({ endorsement: data.shown }));
const confirm = vi.fn().mockResolvedValue(true);
let held: string[] = ["loyalty.read", "loyalty.card.design"];
let view: CardDesignView;

vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => confirm }));
// jsdom has no web fonts: the preview's font load would settle after a synchronous test and re-render
// the strip outside act. The strip's markup never depends on it (the load only bumps a counter), so
// here it simply never finishes.
vi.mock("@/components/loyalty-card/card-assets", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/loyalty-card/card-assets")>()),
  loadCardFonts: () => new Promise<void>(() => {}),
}));
vi.mock("@/components/app/link", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held as never, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/data/api/generated/api", () => ({
  getGetLoyaltyCardDesignQueryKey: () => ["/loyalty/card-design"],
  useGetLoyaltyCardDesign: () => ({ data: view, isLoading: false, isError: false, refetch: vi.fn() }),
  usePutLoyaltyCardDesign: () => ({ mutateAsync: put, isPending: false }),
  usePublishLoyaltyCardDesign: () => ({ mutateAsync: publish, isPending: false }),
  useUnpublishLoyaltyCardDesign: () => ({ mutateAsync: unpublish, isPending: false }),
  usePutLoyaltyCardEndorsement: () => ({ mutateAsync: endorse, isPending: false }),
  previewLoyaltyCardDesign: () => new Promise(() => {}),
}));

const i18n = (await import("@/i18n")).default;
const { CardDesignerPage } = await import("./card-designer-page");

const w = cardRulesNow()!;
const colours = { background: "#1F2A44", foreground: "#FFFFFF", label: "#C9D1E0" };
const ctx = { mode: "visits" as const, tracks: [{ position: 1, size: 8 }], has_photo: false };
const makeView = (over: Partial<CardDesignView> = {}): CardDesignView => {
  const d = w.card_default(colours, ctx, []) as CardDesign;
  return {
    colours,
    ctx,
    custom_branding: true,
    stamp_unit: "order",
    default_design: d,
    draft: null,
    published: null,
    published_at: null,
    revision: 0,
    tracks: [{ position: 1, name_en: "Coffee", name_ar: "قهوة" }],
    programme_name: "Bean Club",
    programme_name_ar: null,
    photo_url: null,
    logo_url: null,
    endorsement: true,
    ...over,
  };
};

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CardDesignerPage />
    </QueryClientProvider>,
  );
const boxes = () => screen.getAllByTestId("grid-element");
/** The footers drawn on the page: the templates, the grid and the wallet mock (no logo, no photo here). */
const footers = () => document.querySelectorAll("svg image").length;
const endorsement = () => screen.getByRole("switch", { name: "Show “rewards by madar” on the card" });

beforeEach(async () => {
  held = ["loyalty.read", "loyalty.card.design"];
  view = makeView();
  put.mockClear();
  publish.mockClear();
  endorse.mockClear();
  confirm.mockClear();
  confirm.mockResolvedValue(true);
  await i18n.changeLanguage("en");
});

describe("CardDesignerPage", () => {
  it("renders the designer in English", () => {
    mount();
    expect(screen.getByRole("heading", { name: "Card design" })).toBeInTheDocument();
    expect(screen.getByTestId("apple-mock")).toHaveAttribute("dir", "ltr");
    expect(screen.getByRole("button", { name: /Classic/ })).toHaveAttribute("aria-pressed", "true");
    expect(boxes()).toHaveLength(1);
  });

  it("renders in Arabic, the card mirrored", async () => {
    await i18n.changeLanguage("ar");
    mount();
    expect(screen.getByRole("heading", { name: "تصميم البطاقة" })).toBeInTheDocument();
    expect(screen.getByTestId("apple-mock")).toHaveAttribute("dir", "rtl");
  });

  it("a template replaces the design", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: /^Bold$/ }));
    expect(screen.getByRole("button", { name: /^Bold$/ })).toHaveAttribute("aria-pressed", "true");
    expect(boxes()).toHaveLength(2);
    expect(boxes()[0]).toHaveAccessibleName(/^Count/);
  });

  it("arrows move the selected box and Shift + arrows resize it", () => {
    mount();
    const bar = boxes()[0];
    expect(bar).toHaveAccessibleName(/column 1, row 5, 12 by 1/);
    act(() => bar.focus());
    fireEvent.keyDown(bar, { key: "ArrowUp" });
    expect(boxes()[0]).toHaveAccessibleName(/column 1, row 4, 12 by 1/);
    fireEvent.keyDown(boxes()[0], { key: "ArrowLeft", shiftKey: true });
    expect(boxes()[0]).toHaveAccessibleName(/column 1, row 4, 11 by 1/);
    fireEvent.keyDown(boxes()[0], { key: "ArrowRight" });
    expect(boxes()[0]).toHaveAccessibleName(/column 2, row 4, 11 by 1/);
  });

  it("shows the crate's problems as they happen", () => {
    mount();
    fireEvent.keyDown(boxes()[0], { key: "ArrowDown" });
    const list = screen.getByTestId("problems");
    expect(within(list).getByText(/covers the “rewards by madar” footer/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
  });

  it("locks the colours without custom branding and says where the brand is set", () => {
    view = makeView({ custom_branding: false });
    mount();
    expect(screen.getByTestId("colours-locked")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings › Brand" })).toHaveAttribute("href", "/settings/brand");
    expect(screen.getByLabelText("Background", { selector: "input[type=color]" })).toBeDisabled();
  });

  it("publishes after the confirm, saving the draft first", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(publish).toHaveBeenCalledOnce());
    expect(confirm.mock.calls[0][0].description).toMatch(/updates within minutes/);
    expect(put).toHaveBeenCalledWith({ data: { design: view.default_design } });
  });

  // Sweep ADMW-W2 (unconfirmed item, confirmed): an edit made while "Save draft" was in
  // flight showed as saved, and Publish then published the older draft without it.
  it("an edit made while a save is in flight is still unsaved, and Publish saves it first", async () => {
    let answer: (v: unknown) => void = () => {};
    put.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    mount();
    fireEvent.keyDown(boxes()[0], { key: "ArrowUp" });
    const sent = put.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(put).toHaveBeenCalledTimes(sent + 1));
    const first = put.mock.calls[sent][0].data.design;
    fireEvent.keyDown(boxes()[0], { key: "ArrowUp" }); // while the save is in flight
    await act(async () => answer({}));
    expect(screen.getByRole("button", { name: "Save draft" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(publish).toHaveBeenCalledOnce());
    const second = put.mock.calls.at(-1)![0].data.design;
    expect(second).not.toEqual(first);
    expect(second.elements[0].cell.row).toBe(first.elements[0].cell.row - 1);
  });

  it("takes “rewards by madar” off the card after the confirm, on every picture of it", async () => {
    mount();
    expect(endorsement()).toBeChecked();
    const before = footers();
    expect(before).toBeGreaterThan(2);
    fireEvent.click(endorsement());
    await waitFor(() => expect(endorse).toHaveBeenCalledWith({ data: { shown: false } }));
    expect(confirm.mock.calls[0][0].title).toMatch(/Take “rewards by madar” off/);
    expect(confirm.mock.calls[0][0].description).toMatch(/cards already added included/);
    await waitFor(() => expect(endorsement()).not.toBeChecked());
    expect(footers()).toBe(0);
    // The design itself is not touched: nothing saved, nothing published.
    expect(put).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it("puts it back, and leaves it alone when the confirm is declined", async () => {
    view = makeView({ endorsement: false });
    mount();
    expect(endorsement()).not.toBeChecked();
    expect(footers()).toBe(0);
    confirm.mockResolvedValueOnce(false);
    fireEvent.click(endorsement());
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(endorse).not.toHaveBeenCalled();
    expect(endorsement()).not.toBeChecked();
    fireEvent.click(endorsement());
    await waitFor(() => expect(endorse).toHaveBeenCalledWith({ data: { shown: true } }));
    expect(confirm.mock.calls[1][0].title).toMatch(/back on the card/);
    await waitFor(() => expect(endorsement()).toBeChecked());
    expect(footers()).toBeGreaterThan(2);
  });

  it("is read-only without loyalty.card.design", () => {
    held = ["loyalty.read"];
    mount();
    expect(endorsement()).toBeDisabled();
    expect(screen.getByTestId("read-only")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publish" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save draft" })).not.toBeInTheDocument();
    expect(boxes()[0]).toHaveAttribute("tabindex", "-1");
  });

  it("is restricted without loyalty.read", () => {
    held = ["loyalty.members.list"];
    mount();
    expect(screen.getByText(/can't open the card design/)).toBeInTheDocument();
  });
});
