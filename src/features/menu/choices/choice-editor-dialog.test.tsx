/**
 * The six-step choice editor: a new list choice walks the steps and saves ONCE
 * with the whole document; the Sugar template starts an amount choice; an
 * existing choice opens on Review; Next stops at a blocking problem; a 422
 * lands on the step it names; a 409 offers Reload; Arabic reads `choices.*`.
 * The generated client is replaced at `./use-choices-api` (phase 2 generates
 * the real hooks); the rule that answers problems is a tiny stand-in for the
 * server's `choice::check`.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { emptyAmount, type ChoiceDoc, type Problem, type TemplateOffer } from "./choice-doc";

Element.prototype.scrollIntoView ??= () => {};
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn().mockResolvedValue(true) }));

const MILK: ChoiceDoc = {
  id: "ch-milk",
  revision: "r1",
  name: "Milk",
  name_ar: "اللبن",
  kind: "list",
  is_active: true,
  sort: 0,
  pick: { min: 1, max: 1 },
  stock: { effect: "none" },
  options: [
    { id: "o-whole", name: "Whole", name_ar: "كامل", price: 0, is_active: true, staff_default: false, recipe: [] },
    { id: "o-oat", name: "Oat", name_ar: "شوفان", price: 1500, is_active: true, staff_default: false, recipe: [] },
  ],
  used_on: [],
  branches: [],
  prices: [],
  facts: { sold: false, legacy_private: false },
};

const SUGAR: TemplateOffer = {
  key: "sugar",
  kind: "amount",
  fits: true,
  doc: {
    name: "Sugar",
    name_ar: "سكر",
    kind: "amount",
    template: "sugar",
    is_active: true,
    sort: 0,
    amount: {
      ...emptyAmount(),
      max: 4,
      step: 0.5,
      unit: "tsp",
      unit_ar: "معلقة",
      if_untouched: "sell_none",
      stops: [
        { label: "Sada", label_ar: "سادة", amount: 0 },
        { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
      ],
    },
    stock: { effect: "none" },
    options: [],
    used_on: [],
    branches: [],
    prices: [],
  },
};
const MILK_OFFER: TemplateOffer = { key: "milk", kind: "list", fits: false, reason: "no_milk_category" };

/** The stand-in for `choice::check`. */
const checkDoc = (d: ChoiceDoc): Problem[] => {
  const out: Problem[] = [];
  if (!d.name.trim()) out.push({ step: "kind", field: "name", code: "name_required", blocking: true });
  d.options.forEach((o, i) => {
    if (!o.name.trim()) out.push({ step: "options", field: `options[${i}].name`, code: "option_name_required", blocking: true });
  });
  return out;
};

const sheet = { title: "Milk", caption: "pick_exactly_one", required: true, rows: [] };
const saved: { current: ChoiceDoc | null } = { current: null };
const saveMock = vi.fn(async (d: ChoiceDoc) => ({ ...d, id: d.id ?? "new-1", revision: "r2" }));
const previewMock = vi.fn(async (d: ChoiceDoc) => ({ sheets: { till: sheet, storefront: sheet, receipt_lines: [] }, problems: checkDoc(d), stock_sample: [] }));
const refetchMock = vi.fn(async () => ({}));
const TEMPLATES = [SUGAR, MILK_OFFER];
const NO_SUMMARIES: never[] = [];

vi.mock("./use-choices-api", () => ({
  useChoiceDoc: () => ({ data: saved.current ?? undefined, refetch: refetchMock }),
  useChoiceTemplates: () => ({ data: TEMPLATES }),
  useChoiceSummaries: () => ({ data: NO_SUMMARIES }),
  useSaveChoice: () => ({ save: saveMock, saving: false }),
  usePreview: () => previewMock,
  fetchChoice: vi.fn(),
  choiceRefusal: (e: { response?: { data?: { code?: string; vars?: { problems?: Problem[] } } } }) => ({
    code: e.response?.data?.code ?? null,
    problems: e.response?.data?.vars?.problems ?? [],
  }),
}));

const LOOKUPS = {
  stock: true,
  ingredients: [],
  ingredientsById: new Map(),
  ingredientCategories: [],
  items: [{ id: "mi_latte", name: "Latte", category_id: "cat_hot", name_translations: {} }],
  menuCategories: [{ id: "cat_hot", name: "Hot", display_order: 1, name_translations: {} }],
  branches: [],
};
vi.mock("./lookups", () => ({ useLookups: () => LOOKUPS }));

const i18n = (await import("@/i18n")).default;
const { ChoiceEditorDialog } = await import("./choice-editor-dialog");

const mount = (choiceId: string | null = null) =>
  render(<ChoiceEditorDialog orgId="org-1" choiceId={choiceId} open onOpenChange={vi.fn()} />);

const next = () => screen.getByRole("button", { name: "Next" });
const waitEnabled = (el: () => HTMLElement) => waitFor(() => expect(el()).toBeEnabled(), { timeout: 3000 });

beforeEach(async () => {
  await i18n.changeLanguage("en");
  saved.current = null;
  saveMock.mockClear();
  previewMock.mockClear();
  refetchMock.mockClear();
});

describe("a new choice", () => {
  it("walks every step and saves once with the whole document", async () => {
    const user = userEvent.setup();
    mount();
    // Step 1: Next is blocked until the name is given.
    await waitFor(() => expect(next()).toBeDisabled());
    await user.type(screen.getByLabelText("Name"), "Milk");
    await waitEnabled(next);
    await user.click(next());

    // Step 2: the one empty row needs a name.
    await waitFor(() => expect(next()).toBeDisabled(), { timeout: 3000 });
    await user.type(screen.getByLabelText("Name"), "Oat");
    await waitEnabled(next);
    await user.click(next());

    // Step 3: a price in EGP.
    fireEvent.change(screen.getByLabelText("Oat Price"), { target: { value: "15" } });
    await user.click(next());
    // Step 4 (stock), step 5 (where it is used), step 6 (review).
    expect(screen.getByText("What leaves stock when it is chosen?")).toBeInTheDocument();
    await user.click(next());
    expect(screen.getByText("Where it is used", { selector: "h3" })).toBeInTheDocument();
    await user.click(next());
    expect(screen.getByRole("heading", { name: "Review" })).toBeInTheDocument();

    await waitEnabled(() => screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(1));
    const doc = saveMock.mock.calls[0][0];
    expect(doc).toMatchObject({ name: "Milk", kind: "list", pick: { min: 1, max: 1 }, stock: { effect: "none" } });
    expect(doc.options).toHaveLength(1);
    expect(doc.options[0]).toMatchObject({ name: "Oat", price: 1500, is_active: true });
    expect(doc.options[0].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(doc.id).toBeUndefined();
    // A walk through six steps: well past the 5 s default when the whole suite runs in parallel.
  }, 20_000);

  it("starts an amount choice from the Sugar template", async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole("radio", { name: /An amount on a dial/ }));
    // Both kinds' templates stay on screen, each under its kind (design §4 step 1); one that does not fit is greyed.
    expect(screen.getByRole("button", { name: "Milk types" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Sugar levels" }));
    expect(screen.getByLabelText("Name")).toHaveValue("Sugar");
    await waitEnabled(next);
    await user.click(next());
    expect(screen.getByLabelText("Unit word")).toHaveValue("tsp");
    expect(screen.getAllByLabelText("Level name")).toHaveLength(2);
    for (let i = 0; i < 4; i++) {
      await waitEnabled(next);
      await user.click(next());
    }
    await waitEnabled(() => screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(1));
    expect(saveMock.mock.calls[0][0]).toMatchObject({ kind: "amount", template: "sugar", name: "Sugar" });
    expect(saveMock.mock.calls[0][0].amount?.stops).toHaveLength(2);
    expect(saveMock.mock.calls[0][0].options).toEqual([]);
  });

  it("greys a template that does not fit and says why", async () => {
    mount();
    expect(screen.getByRole("button", { name: "Milk types" })).toBeDisabled();
    expect(screen.getByText("Add an ingredient category for milk first")).toBeInTheDocument();
  });
});

describe("an existing choice", () => {
  beforeEach(() => {
    saved.current = structuredClone(MILK);
  });

  it("opens on Review, Save waits for a change, and the rail marks the changed step", async () => {
    const user = userEvent.setup();
    mount("ch-milk");
    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /^Edit The choices/ }));
    const rows = screen.getAllByLabelText("Name");
    await user.clear(rows[1]);
    await user.type(rows[1], "Oat milk");
    const rail = document.querySelector('[data-rail-step="options"]') as HTMLElement;
    expect(within(rail).getByRole("img", { name: "Changed" })).toBeInTheDocument();
    await waitEnabled(() => screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(1));
    expect(saveMock.mock.calls[0][0]).toMatchObject({ id: "ch-milk", revision: "r1" });
    expect(saveMock.mock.calls[0][0].options[1].name).toBe("Oat milk");
  });

  it("a 422 CHOICE_INVALID puts its problems on the step they name", async () => {
    const user = userEvent.setup();
    saveMock.mockRejectedValueOnce({
      response: { data: { code: "CHOICE_INVALID", vars: { problems: [{ step: "prices", field: "options[1].price", code: "option_price_negative", blocking: true }] } } },
    });
    mount("ch-milk");
    await screen.findByRole("heading", { name: "Review" });
    await user.click(screen.getByRole("button", { name: /^Edit The choices/ }));
    await user.type(screen.getAllByLabelText("Name")[0], "!");
    await waitEnabled(() => screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("A price cannot be below 0.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Prices" })).toBeInTheDocument();
    expect(document.querySelector('[data-rail-step="prices"] [data-problem-dot]')).not.toBeNull();
    expect(screen.getByText("Some settings need fixing before saving.")).toBeInTheDocument();
  });

  it("a 409 CHOICE_CHANGED offers Reload, which asks the server again", async () => {
    const user = userEvent.setup();
    saveMock.mockRejectedValueOnce({ response: { status: 409, data: { code: "CHOICE_CHANGED" } } });
    mount("ch-milk");
    await screen.findByRole("heading", { name: "Review" });
    await user.click(screen.getByRole("button", { name: /^Edit The choices/ }));
    await user.type(screen.getAllByLabelText("Name")[0], "!");
    await waitEnabled(() => screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Someone else saved this choice meanwhile. Reload to see their changes.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reload" }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("Arabic", () => {
  it("reads every visible word from choices.* in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount();
    expect(screen.getByText("اختيار جديد")).toBeInTheDocument();
    expect(screen.getByText(i18n.t("choices.kind.title"))).toBeInTheDocument();
    expect(screen.getByText(i18n.t("choices.kind.list"))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: i18n.t("choices.actions.next") })).toBeInTheDocument();
    expect(i18n.t("choices.kind.list")).not.toBe("Pick from a list");
    // a problem is worded from choices.problem.<code>
    expect(await screen.findByText(i18n.t("choices.problem.name_required"), {}, { timeout: 3000 })).toBeInTheDocument();
  });
});
