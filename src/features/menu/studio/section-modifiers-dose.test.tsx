/**
 * Menu Studio › Modifiers: where a dose starts for each size of the item.
 *
 * The requests are the real generated ones, caught at the transport. Pinned:
 * an item with no dose group renders exactly what it rendered before the dose
 * existed; a dose group's card carries its range and, per size, where it
 * starts and the most it may be, prefilled; Save is one
 * `PUT /menu-items/{id}/doses/{gid}` holding only the sizes that have a value,
 * the ceilings always sent; an amount outside the rule, or a start above the
 * size's most, is refused before the request; and the "deducted twice" warning shows only when the server says so.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { GroupOut, ItemDose } from "@/data/api/generated/models";
import type { AttachDraft } from "./util";

Element.prototype.scrollIntoView ??= () => {};

let held: string[] = [];
vi.mock("../choices/use-choices-api", () => ({ useChoicesApiAvailable: () => false }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useCan: (c: string) => held.includes(c) };
});
vi.mock("@/components/app/link", () => ({ Link: (p: { children: React.ReactNode }) => <a>{p.children}</a> }));
vi.mock("@/features/menu/groups/group-editor-dialog", () => ({ GroupEditorDialog: () => null }));

const listed = (id: string, name: string, over: Partial<GroupOut> = {}): GroupOut => ({
  id,
  org_id: "org-1",
  name,
  name_translations: {},
  selection_type: "multi",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  sort: 0,
  is_active: true,
  legacy_addon_type: "extra",
  effect: "adds",
  options: [],
  ...over,
});
const draft = (id: string, name: string, option: string): AttachDraft => ({
  group_id: id,
  name,
  legacy_addon_type: "extra",
  selection_type: "multi",
  min: 0,
  max: null,
  is_required: false,
  included_option_ids: null,
  allOptions: [{ id: `${id}-o`, name: option, price: 0 }],
});

const RULE = { min: 0, max: 20, step: 1, default: 14, decimals: 0, unit: "g" };
const dose = (over: Partial<ItemDose> = {}): ItemDose => ({
  group_id: "g-dose",
  group_name: "Coffee dose",
  option_id: "g-dose-o",
  option_name: "Coffee",
  rule: RULE,
  by_size: { Small: 14 },
  max_by_size: {},
  doubles_up: false,
  stops: [],
  stops_source: "none",
  ...over,
});

const EXTRAS = draft("g-extras", "Extras", "Extra shot");
const DOSE = draft("g-dose", "Coffee dose", "Coffee");

let groups: GroupOut[];
let doses: ItemDose[];
let refuse: AxiosError | null = null;
const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string | RegExp) =>
  calls.filter((c) => c.method === method && (typeof url === "string" ? c.url === url : url.test(c.url ?? "")));

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (method === "GET" && url === "/modifier-groups") return groups;
    if (method === "GET" && url === "/menu-items/m-1/doses") return doses;
    if (method === "PUT" && url.startsWith("/menu-items/m-1/doses/")) {
      if (refuse) throw refuse;
      const gid = url.slice(url.lastIndexOf("/") + 1);
      const body = config.data as { by_size: Record<string, number>; max_by_size?: Record<string, number> };
      doses = doses.map((d) => (d.group_id === gid ? { ...d, by_size: body.by_size, max_by_size: body.max_by_size ?? d.max_by_size } : d));
      return doses;
    }
    return [];
  },
}));

const i18n = (await import("@/i18n")).default;
const { SectionModifiers } = await import("./section-modifiers");

const mount = (attached: AttachDraft[], sizes = ["Small", "Large"]) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <div id="studio-section-sizes" />
      <SectionModifiers orgId="org-1" itemId="m-1" attached={attached} setAttached={vi.fn()} sizes={sizes} />
    </QueryClientProvider>,
  );

const block = () => screen.findByRole("group", { name: "Coffee dose: starting amount per size" });
const field = (el: HTMLElement, size: string) => within(el).getByRole("spinbutton", { name: `${size} starts at` });
const most = (el: HTMLElement, size: string) => within(el).getByRole("spinbutton", { name: `${size} goes up to` });
const type = (input: HTMLElement, text: string) => {
  fireEvent.change(input, { target: { value: text } });
  fireEvent.blur(input);
};

beforeEach(async () => {
  held = ["menu.items.read", "menu.items.edit"];
  groups = [listed("g-extras", "Extras"), listed("g-dose", "Coffee dose", { amount: RULE })];
  doses = [dose()];
  refuse = null;
  calls.length = 0;
  await i18n.changeLanguage("en");
});
// Mounted components follow a language switch: do it inside act.
afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage("en");
  });
});

describe("an item with no dose group", () => {
  it("renders exactly what it rendered before the dose existed", async () => {
    // Sauces is not attached: the picker enabling is the sign the groups have landed.
    groups = [listed("g-extras", "Extras"), listed("g-sauce", "Sauces")];
    doses = [];
    const { container } = mount([EXTRAS]);
    await waitFor(() => expect(sent("GET", "/modifier-groups")).toHaveLength(1));
    await waitFor(() => expect(screen.getByRole("combobox")).toBeEnabled());
    await new Promise((r) => setTimeout(r, 20));
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.queryByText(/^Dose /)).toBeNull();
    expect(screen.queryByRole("spinbutton", { name: /starts at/i })).toBeNull();
  });
});

describe("an item with a dose group", () => {
  it("marks the dose group's card with its range, and no other card", async () => {
    mount([EXTRAS, DOSE]);
    const el = await block();
    expect(screen.getAllByText("Dose 0–20 g")).toHaveLength(1);
    expect(screen.getByText("Dose 0–20 g").closest("[data-dose-card]")).toContainElement(el);
  });

  it("has a start and a most per size, prefilled, the default and the group's max standing in for a size with none", async () => {
    mount([EXTRAS, DOSE]);
    const el = await block();
    expect(sent("GET", "/menu-items/m-1/doses")).toHaveLength(1);
    expect(within(el).getAllByRole("spinbutton")).toHaveLength(4);
    expect(field(el, "Small")).toHaveValue("14");
    expect(field(el, "Large")).toHaveValue("");
    expect(field(el, "Large")).toHaveAttribute("placeholder", "14");
    expect(within(el).getByText("Starting amount and most per size")).toBeInTheDocument();
    expect(within(el).getByText("A size left empty starts at 14 g. A size with no most of its own goes up to 20 g.")).toBeInTheDocument();
    // Each size's two fields sit together under its name.
    const large = within(el).getByRole("group", { name: "Large" });
    expect(within(large).getAllByRole("spinbutton")).toEqual([field(el, "Large"), most(el, "Large")]);
    expect(most(el, "Small")).toHaveValue("");
    expect(most(el, "Small")).toHaveAttribute("placeholder", "20");
  });

  it("shows the stored most of each size that has one", async () => {
    doses = [dose({ by_size: { Small: 14 }, max_by_size: { Small: 15 } })];
    mount([DOSE]);
    const el = await block();
    expect(most(el, "Small")).toHaveValue("15");
    expect(most(el, "Large")).toHaveValue("");
  });

  it("saves the most of each size with the starting amounts, in one request", async () => {
    mount([DOSE]);
    const el = await block();
    type(most(el, "Small"), "15");
    type(field(el, "Large"), "18");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(sent("PUT", "/menu-items/m-1/doses/g-dose")).toHaveLength(1));
    expect(sent("PUT", "/menu-items/m-1/doses/g-dose")[0].data).toEqual({ by_size: { Small: 14, Large: 18 }, max_by_size: { Small: 15 } });
    await waitFor(() => expect(most(el, "Small")).toHaveValue("15"));
  });

  it("an emptied most is left out, and the empty set is still sent so the server clears it", async () => {
    doses = [dose({ max_by_size: { Small: 15, Large: 20 } })];
    mount([DOSE]);
    const el = await block();
    type(most(el, "Small"), "");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(sent("PUT", "/menu-items/m-1/doses/g-dose")).toHaveLength(1));
    expect(sent("PUT", "/menu-items/m-1/doses/g-dose")[0].data).toEqual({ by_size: { Small: 14 }, max_by_size: { Large: 20 } });
    calls.length = 0;
    type(most(el, "Large"), "");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(sent("PUT", "/menu-items/m-1/doses/g-dose")).toHaveLength(1));
    expect(sent("PUT", "/menu-items/m-1/doses/g-dose")[0].data).toEqual({ by_size: { Small: 14 }, max_by_size: {} });
  });

  it("refuses a start above the size's most, before asking the server", async () => {
    mount([DOSE]);
    const el = await block();
    // Small starts at its own 14: the start is what is wrong.
    type(most(el, "Small"), "12");
    // Large has no start of its own, so it starts at the default, 14: the most is too low.
    type(most(el, "Large"), "10");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(within(el).getAllByText("Starts above the most this size may be.")).toHaveLength(2));
    expect(field(el, "Small")).toHaveAttribute("aria-invalid", "true");
    expect(most(el, "Large")).toHaveAttribute("aria-invalid", "true");
    expect(sent("PUT", /doses/)).toHaveLength(0);
  });

  it("refuses a most outside the rule's range", async () => {
    mount([DOSE]);
    const el = await block();
    type(most(el, "Large"), "21");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    expect(await within(el).findByText("Must be between 0 and 20.")).toBeInTheDocument();
    expect(sent("PUT", /doses/)).toHaveLength(0);
  });

  it("sends only the sizes that have a value", async () => {
    mount([DOSE]);
    const el = await block();
    type(field(el, "Large"), "18");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(sent("PUT", "/menu-items/m-1/doses/g-dose")).toHaveLength(1));
    expect(sent("PUT", "/menu-items/m-1/doses/g-dose")[0].data).toEqual({ by_size: { Small: 14, Large: 18 }, max_by_size: {} });
    await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
    // The answer is the item's doses: no second read.
    expect(sent("GET", "/menu-items/m-1/doses")).toHaveLength(1);
  });

  it("an emptied field means the default: its size is left out of the body", async () => {
    mount([DOSE]);
    const el = await block();
    type(field(el, "Small"), "");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(sent("PUT", "/menu-items/m-1/doses/g-dose")).toHaveLength(1));
    expect(sent("PUT", "/menu-items/m-1/doses/g-dose")[0].data).toEqual({ by_size: {}, max_by_size: {} });
  });

  it("refuses an amount outside the rule's range, before asking the server", async () => {
    mount([DOSE]);
    const el = await block();
    type(field(el, "Large"), "21");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    expect(await within(el).findByText("Must be between 0 and 20.")).toBeInTheDocument();
    expect(sent("PUT", /doses/)).toHaveLength(0);
  });

  it("a one-decimal dose takes 17.5, in Arabic digits too", async () => {
    doses = [dose({ rule: { ...RULE, step: 0.5, decimals: 1 }, by_size: { Small: 17.5 } })];
    mount([DOSE]);
    const el = await block();
    expect(field(el, "Small")).toHaveValue("17.5");
    // One decimal reads as one decimal everywhere: the range, the default.
    expect(screen.getByText("Dose 0.0–20.0 g")).toBeInTheDocument();
    expect(field(el, "Large")).toHaveAttribute("placeholder", "14.0");
    type(field(el, "Large"), "١٨٫٥");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(sent("PUT", "/menu-items/m-1/doses/g-dose")).toHaveLength(1));
    expect(sent("PUT", "/menu-items/m-1/doses/g-dose")[0].data).toEqual({ by_size: { Small: 17.5, Large: 18.5 }, max_by_size: {} });
  });

  it("a whole-number dose refuses 17.5", async () => {
    mount([DOSE]);
    const el = await block();
    type(field(el, "Large"), "17.5");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    expect(await within(el).findByText("Whole numbers only.")).toBeInTheDocument();
    expect(sent("PUT", /doses/)).toHaveLength(0);
  });

  it("the server's refusal reads through the house error toast", async () => {
    refuse = new AxiosError("400", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      data: { code: "DOSE_RULE_INVALID", error: "Large is not a size of this item" },
    } as AxiosResponse);
    mount([DOSE]);
    const el = await block();
    type(field(el, "Large"), "18");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    const { getErrorMessage } = await import("@/data/api/errors");
    expect(vi.mocked(toast.error).mock.calls[0][0]).toBe(getErrorMessage(refuse));
  });

  it("warns that the dose is deducted twice only when the server says so", async () => {
    mount([DOSE]);
    const el = await block();
    expect(within(el).queryByText(/deducted twice/)).not.toBeInTheDocument();
  });

  it("the warning says to take it out of the recipe, and goes there", async () => {
    doses = [dose({ doubles_up: true })];
    mount([DOSE]);
    const el = await block();
    expect(within(el).getByText(/own recipe also contains what this dose deducts.*deducted twice.*Take it out of the recipe/)).toBeInTheDocument();
    const target = document.getElementById("studio-section-sizes")!;
    target.scrollIntoView = vi.fn();
    fireEvent.click(within(el).getByRole("button", { name: "Go to the recipe" }));
    expect(target.scrollIntoView).toHaveBeenCalledOnce();
  });

  it("says when the dose has no option to sell yet", async () => {
    doses = [dose({ option_id: null, option_name: null })];
    mount([DOSE]);
    const el = await block();
    expect(within(el).getByText(/Add the one option this dose sells, and give it a recipe for one unit\./)).toBeInTheDocument();
  });

  it("an item sold at one price has one field, with no size word", async () => {
    doses = [dose({ by_size: {} })];
    mount([DOSE], ["one_size"]);
    const el = await block();
    expect(within(el).getByRole("spinbutton", { name: "Starts at" })).toHaveValue("");
    type(within(el).getByRole("spinbutton", { name: "Starts at" }), "16");
    type(within(el).getByRole("spinbutton", { name: "Up to" }), "18");
    fireEvent.click(within(el).getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(sent("PUT", "/menu-items/m-1/doses/g-dose")).toHaveLength(1));
    expect(sent("PUT", "/menu-items/m-1/doses/g-dose")[0].data).toEqual({ by_size: { one_size: 16 }, max_by_size: { one_size: 18 } });
  });

  it("without menu.items.edit the amounts are read, not changed", async () => {
    held = ["menu.items.read"];
    mount([DOSE]);
    const el = await block();
    expect(field(el, "Small")).toBeDisabled();
    expect(most(el, "Small")).toBeDisabled();
    expect(within(el).queryByRole("button", { name: "Save amounts" })).not.toBeInTheDocument();
  });

  it("a dose group attached but not saved yet has no amounts to set", async () => {
    doses = [];
    mount([EXTRAS, DOSE]);
    await waitFor(() => expect(screen.getByText("Dose 0–20 g")).toBeInTheDocument());
    expect(screen.queryByRole("spinbutton", { name: /starts at/i })).toBeNull();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    doses = [dose({ doubles_up: true })];
    mount([DOSE]);
    const el = await screen.findByRole("group", { name: "Coffee dose: كمية البداية لكل حجم" });
    expect(within(el).getByRole("button", { name: "حفظ الكميات" })).toBeInTheDocument();
    expect(within(el).getByText("كمية البداية والحد الأقصى لكل حجم")).toBeInTheDocument();
    expect(within(el).getByRole("spinbutton", { name: "Large يصل إلى" })).toBeInTheDocument();
    expect(within(el).getByText(/فسيُخصم مرتين/)).toBeInTheDocument();
  });
});

describe("the per-drink Required / Min / Max overrides", () => {
  it("a dose group's card shows none of them", async () => {
    mount([DOSE]);
    await block();
    const card = screen.getByText("Dose 0–20 g").closest("[data-dose-card]") as HTMLElement;
    expect(within(card).queryByRole("switch", { name: "Required" })).toBeNull();
    expect(within(card).queryByText("Min")).toBeNull();
    expect(within(card).queryByText("Max")).toBeNull();
  });

  it("a pick group's card still shows them", async () => {
    mount([EXTRAS]);
    await screen.findByText("Extras");
    expect(screen.getByRole("switch", { name: "Required" })).toBeInTheDocument();
    expect(screen.getByText("Min")).toBeInTheDocument();
    expect(screen.getByText("Max")).toBeInTheDocument();
  });

  it("refuses Min above Max with an inline error, and tells the page so Save is disabled", async () => {
    const onBoundsInvalid = vi.fn();
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <div id="studio-section-sizes" />
        <SectionModifiers
          orgId="org-1"
          itemId="m-1"
          attached={[{ ...EXTRAS, min: 3, max: 1 }]}
          setAttached={vi.fn()}
          onBoundsInvalid={onBoundsInvalid}
        />
      </QueryClientProvider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Min can't be higher than Max.");
    expect(onBoundsInvalid).toHaveBeenLastCalledWith(true);
  });

  it("Min equal to Max, or no Max, is fine", async () => {
    const onBoundsInvalid = vi.fn();
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <div id="studio-section-sizes" />
        <SectionModifiers
          orgId="org-1"
          itemId="m-1"
          attached={[{ ...EXTRAS, min: 2, max: 2 }, { ...DOSE, min: 5, max: null }]}
          setAttached={vi.fn()}
          onBoundsInvalid={onBoundsInvalid}
        />
      </QueryClientProvider>,
    );
    await screen.findByText("Extras");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onBoundsInvalid).toHaveBeenLastCalledWith(false);
  });
});
