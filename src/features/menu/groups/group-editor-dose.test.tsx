/**
 * The choice-group editor's "Sold as an amount" (the dose).
 *
 * The requests are the real generated ones, caught at the transport, so what
 * is pinned here is what goes on the wire: the rule is one `PUT …/amount` with
 * exactly the typed numbers, an unchanged rule is not written again, switching
 * a stored dose off asks first (its items lose their per-size starting
 * amounts) and is one `DELETE …/amount` at Save, and a swap group is never
 * offered the switch.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { GroupOptionOut, GroupOut } from "@/data/api/generated/models";

Element.prototype.scrollIntoView ??= () => {};

const confirm = vi.fn();
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => confirm }));

const option = (over: Partial<GroupOptionOut> = {}): GroupOptionOut => ({
  id: "o-1",
  name: "Coffee",
  name_translations: {},
  price: 0,
  is_active: true,
  is_default: false,
  sort: 0,
  recipe: [],
  ...over,
});
const group = (over: Partial<GroupOut> = {}): GroupOut => ({
  id: "g-1",
  org_id: "org-1",
  name: "Coffee dose",
  name_translations: {},
  selection_type: "multi",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  sort: 0,
  is_active: true,
  legacy_addon_type: "coffee_dose",
  effect: "adds",
  options: [option()],
  ...over,
});
const RULE = { min: 0, max: 20, step: 1, default: 14, decimals: 0, unit: "g" };
/** What this editor always says beside the numbers to a server that knows them: no Arabic unit word, not optional, no named stops. */
const PLAIN = { unit_ar: "", optional: false, stops: [] };
/** A stored rule as this server answers it (`optional` and `stops` always; `unit_ar` only when set). */
const STORED = { ...RULE, optional: false, stops: [] };

/** The items the group is on, and the per-size starting amounts each holds for it. */
let usage: { item_id: string }[] = [];
let bySize: Record<string, number> = {};
let refuse: AxiosError | null = null;
const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string | RegExp) =>
  calls.filter((c) => c.method === method && (typeof url === "string" ? c.url === url : url.test(c.url ?? "")));

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (method === "GET" && url === "/modifier-groups/g-1/usage") return usage;
    if (method === "GET" && /^\/menu-items\/[^/]+\/doses$/.test(url)) return [{ group_id: "g-1", group_name: "Coffee dose", rule: RULE, by_size: bySize, doubles_up: false }];
    if (method === "GET" && /^\/menu-items\/[^/]+$/.test(url)) return { id: "m-1", sizes: [] };
    if (method === "GET") return [];
    if (url.endsWith("/amount")) {
      if (refuse) throw refuse;
      return method === "PUT" ? config.data : undefined;
    }
    if (method === "PATCH" && /^\/modifier-groups\/[^/]+$/.test(url)) return { ...group(), ...(config.data as object) };
    return {};
  },
}));

const i18n = (await import("@/i18n")).default;
const { GroupEditorDialog } = await import("./group-editor-dialog");

const onOpenChange = vi.fn();
const mount = (g: GroupOut | null) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <GroupEditorDialog orgId="org-1" group={g} open onOpenChange={onOpenChange} />
    </QueryClientProvider>,
  );

const theSwitch = () => screen.findByRole("switch", { name: "Sold as an amount" });
/** Type into one of the kit's number fields: it reads the text when it loses focus. */
const type = (label: string, text: string) => {
  const field = screen.getByRole("spinbutton", { name: label });
  fireEvent.change(field, { target: { value: text } });
  fireEvent.blur(field);
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
/** Switch the dose on, and wait for the server's answer to whether it knows named stops (`GET /dose-presets`). */
const doseOn = async () => {
  fireEvent.click(await theSwitch());
  await screen.findByRole("switch", { name: "Optional" });
};

beforeEach(async () => {
  refuse = null;
  usage = [];
  bySize = {};
  calls.length = 0;
  onOpenChange.mockReset();
  confirm.mockReset().mockResolvedValue(true);
  await i18n.changeLanguage("en");
});
// Mounted components follow a language switch (even to the same language): do it inside act.
afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage("en");
  });
});

describe("the group editor: sold as an amount", () => {
  it("an ordinary group has the switch off and no rule fields", async () => {
    mount(group());
    expect(await theSwitch()).not.toBeChecked();
    expect(screen.queryByRole("spinbutton", { name: "Least" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Unit")).not.toBeInTheDocument();
  });

  it("a dose asks no pick rule: how many to pick means nothing for an amount", async () => {
    mount(group());
    expect(await screen.findByText("Customer must pick")).toBeInTheDocument();
    fireEvent.click(await theSwitch());
    expect(screen.queryByText("Customer must pick")).not.toBeInTheDocument();
    // Off again: the question is back, as it was.
    fireEvent.click(await theSwitch());
    expect(screen.getByText("Customer must pick")).toBeInTheDocument();
  });

  it("switching it on shows the rule's fields and says what it does", async () => {
    mount(group());
    fireEvent.click(await theSwitch());
    for (const name of ["Least", "Most", "Step", "Starts at"]) expect(screen.getByRole("spinbutton", { name })).toBeInTheDocument();
    expect(screen.getByLabelText("Unit")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Decimals" })).toBeInTheDocument();
    expect(screen.getByText(/dial instead of a list.*each unit deducts this group's option recipe once/i)).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Least" })).toHaveValue("0");
    expect(screen.getByRole("spinbutton", { name: "Step" })).toHaveValue("1");
  });

  it("saves the rule as one PUT with exactly what was typed", async () => {
    mount(group());
    await doseOn();
    type("Most", "20");
    type("Starts at", "14");
    fireEvent.change(screen.getByLabelText("Unit"), { target: { value: "g" } });
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(sent("PUT", "/modifier-groups/g-1/amount")[0].data).toEqual({ ...RULE, ...PLAIN });
    // A dose deducts: the group is saved as one that adds ingredients.
    expect((sent("PATCH", "/modifier-groups/g-1")[0].data as { effect: string }).effect).toBe("adds");
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sent("DELETE", /amount$/)).toHaveLength(0);
  });

  it("one decimal: a step of 0.5 and a start of 17.5, typed in Arabic digits too", async () => {
    mount(group());
    await doseOn();
    fireEvent.click(screen.getByRole("radio", { name: "One decimal" }));
    type("Most", "٢٢");
    type("Step", "0.5");
    type("Starts at", "١٧٫٥");
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(sent("PUT", "/modifier-groups/g-1/amount")[0].data).toEqual({ min: 0, max: 22, step: 0.5, default: 17.5, decimals: 1, ...PLAIN });
  });

  it("refuses a range that does not hold together, before asking the server", async () => {
    mount(group());
    fireEvent.click(await theSwitch());
    type("Least", "10");
    type("Most", "5");
    type("Starts at", "7");
    save();
    expect(await screen.findByText("Must be at least the least amount.")).toBeInTheDocument();
    type("Most", "20");
    type("Starts at", "21");
    save();
    expect(await screen.findByText("Must be inside the range.")).toBeInTheDocument();
    type("Starts at", "14");
    type("Step", "0");
    save();
    expect(await screen.findByText("Must be above 0.")).toBeInTheDocument();
    type("Step", "0.5");
    save();
    expect(await screen.findByText("Whole numbers only. Choose one decimal above to allow 0.5.")).toBeInTheDocument();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });

  it("opens a dose group with its rule, and does not write an unchanged rule again", async () => {
    mount(group({ amount: { ...STORED, decimals: 1, step: 0.5, default: 17.5 } }));
    expect(await theSwitch()).toBeChecked();
    expect(screen.getByRole("spinbutton", { name: "Starts at" })).toHaveValue("17.5");
    // One decimal reads as one decimal: 20.0, never 20.
    expect(screen.getByRole("spinbutton", { name: "Most" })).toHaveValue("20.0");
    expect(screen.getByRole("radio", { name: "One decimal" })).toBeChecked();
    expect(screen.getByLabelText("Unit")).toHaveValue("g");
    save();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sent("PUT", /amount$/)).toHaveLength(0);
    expect(sent("DELETE", /amount$/)).toHaveLength(0);
  });

  it("switching a dose off asks first, saying the per-size starting amounts go", async () => {
    confirm.mockResolvedValue(false);
    mount(group({ amount: STORED }));
    fireEvent.click(await theSwitch());
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(confirm.mock.calls[0][0].destructive).toBe(true);
    expect(String(confirm.mock.calls[0][0].description)).toMatch(/starting amounts .*each size.* removed/i);
    expect(await theSwitch()).toBeChecked();
    save();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sent("DELETE", /amount$/)).toHaveLength(0);
  });

  it("then sends one DELETE at Save, and no rule", async () => {
    mount(group({ amount: STORED }));
    fireEvent.click(await theSwitch());
    await waitFor(async () => expect(await theSwitch()).not.toBeChecked());
    expect(screen.queryByRole("spinbutton", { name: "Most" })).not.toBeInTheDocument();
    // Nothing is sent until Save: Cancel leaves the dose as it was.
    expect(sent("DELETE", /amount$/)).toHaveLength(0);
    save();
    await waitFor(() => expect(sent("DELETE", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(sent("PUT", /amount$/)).toHaveLength(0);
  });

  it("changing the decimals asks first when an item holds per-size amounts: those that no longer fit go", async () => {
    usage = [{ item_id: "m-1" }];
    bySize = { Small: 17.5 };
    confirm.mockResolvedValue(false);
    mount(group({ amount: { ...STORED, decimals: 1, step: 0.5 } }));
    await theSwitch();
    fireEvent.click(screen.getByRole("radio", { name: "Whole numbers" }));
    type("Step", "1");
    save();
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(String(confirm.mock.calls[0][0].description)).toMatch(/starting amounts .*no longer fit.* removed.*start at the group's/i);
    expect(sent("GET", "/menu-items/m-1/doses")).toHaveLength(1);
    // Declined: nothing at all is written, and the editor stays open.
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
    expect(onOpenChange).not.toHaveBeenCalledWith(false);

    confirm.mockResolvedValue(true);
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(sent("PUT", "/modifier-groups/g-1/amount")[0].data).toEqual({ ...RULE, decimals: 0, step: 1, ...PLAIN });
  });

  it("changing the decimals asks nothing when no item holds a per-size amount", async () => {
    usage = [{ item_id: "m-1" }];
    mount(group({ amount: STORED }));
    await theSwitch();
    fireEvent.click(screen.getByRole("radio", { name: "One decimal" }));
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(sent("PUT", "/modifier-groups/g-1/amount")[0].data).toEqual({ ...RULE, decimals: 1, ...PLAIN });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("a rule changed without touching the decimals asks nothing and reads no item", async () => {
    usage = [{ item_id: "m-1" }];
    bySize = { Small: 14 };
    mount(group({ amount: STORED }));
    await theSwitch();
    type("Most", "22");
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(confirm).not.toHaveBeenCalled();
    expect(sent("GET", /doses$/)).toHaveLength(0);
  });

  it("a group never saved as a dose is switched off without a question", async () => {
    mount(group());
    fireEvent.click(await theSwitch());
    fireEvent.click(await theSwitch());
    expect(await theSwitch()).not.toBeChecked();
    expect(confirm).not.toHaveBeenCalled();
  });

  it("a swap group cannot be sold as an amount: the switch is disabled, with the reason", async () => {
    mount(group({ effect: "swaps", legacy_addon_type: "milk_type", swap_category_id: "cat-1", options: [option({ replaces_ingredient_id: "i-1" })] }));
    const sw = await theSwitch();
    expect(sw).toBeDisabled();
    expect(screen.getByText("A group that swaps an ingredient cannot be sold as an amount.")).toBeInTheDocument();
    fireEvent.click(sw);
    expect(sw).not.toBeChecked();
  });

  it("while it is a dose, the group cannot be made a swap", async () => {
    mount(group({ amount: STORED }));
    await theSwitch();
    const effects = screen.getByRole("radiogroup", { name: "What does choosing do?" });
    const [none, adds, swaps] = within(effects).getAllByRole("radio");
    expect(adds).toBeChecked();
    expect(none).toBeDisabled();
    expect(swaps).toBeDisabled();
  });

  it("the server's refusal of a swap group reads through the house error toast", async () => {
    refuse = new AxiosError("409", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 409,
      data: { code: "DOSE_GROUP_SWAPS", error: "A group that swaps an ingredient cannot be a dose" },
    } as AxiosResponse);
    mount(group());
    fireEvent.click(await theSwitch());
    type("Most", "20");
    type("Starts at", "14");
    save();
    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    const { getErrorMessage } = await import("@/data/api/errors");
    expect(vi.mocked(toast.error).mock.calls[0][0]).toBe(getErrorMessage(refuse));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("says when the dose has no option to sell, without blocking Save", async () => {
    mount(group({ amount: RULE, options: [] }));
    await theSwitch();
    expect(screen.getByText("Add the one option this dose sells, and give it a recipe for one unit.")).toBeInTheDocument();
    save();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("says that only the first option is sold when there is more than one", async () => {
    mount(group({ amount: RULE, options: [option(), option({ id: "o-2", name: "Decaf", sort: 1 })] }));
    await theSwitch();
    expect(screen.getByText("Only the first active option, Coffee, is sold as the dose.")).toBeInTheDocument();
    expect(screen.queryByText(/Add the one option/)).not.toBeInTheDocument();
  });

  it("an ordinary group says nothing about the dose's option", async () => {
    mount(group({ options: [] }));
    await theSwitch();
    expect(screen.queryByText(/Add the one option/)).not.toBeInTheDocument();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount(group({ amount: STORED }));
    expect(await screen.findByRole("switch", { name: "يُباع بالكمية" })).toBeChecked();
    expect(screen.getByRole("spinbutton", { name: "أقل كمية" })).toHaveValue("0");
  });
});

/*
 * A save that wrote the rule and then failed (here: the page's onSaved) is
 * retried against what it wrote: switching the dose off before the retry
 * clears the rule the first attempt stored (review of WEB-19).
 */
describe("the group editor: a retry after the rule was written", () => {
  it("clears the rule the first attempt wrote when the dose is switched off before the retry", async () => {
    const onSaved = vi.fn().mockImplementationOnce(() => {
      throw new Error("The list could not refresh");
    });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <GroupEditorDialog orgId="org-1" group={group()} open onOpenChange={onOpenChange} onSaved={onSaved} />
      </QueryClientProvider>,
    );
    fireEvent.click(await theSwitch());
    type("Most", "20");
    type("Starts at", "14");
    fireEvent.change(screen.getByLabelText("Unit"), { target: { value: "g" } });
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());

    fireEvent.click(await theSwitch());
    await waitFor(async () => expect(await theSwitch()).not.toBeChecked());
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(2));
    expect(sent("DELETE", "/modifier-groups/g-1/amount")).toHaveLength(1);
  });
});

describe("the group editor: the Arabic name and the Active switch", () => {
  it("the Arabic name field reads Arabic name, not Name (ع)", async () => {
    mount(group());
    await theSwitch();
    expect(screen.getAllByLabelText("Arabic name").length).toBeGreaterThan(0);
    expect(screen.queryByText("Name (ع)")).not.toBeInTheDocument();
  });

  it("the Arabic name label reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount(group());
    expect((await screen.findAllByText("الاسم بالعربية")).length).toBeGreaterThan(0);
  });

  it("a new group is Active by default", async () => {
    mount(null);
    expect(await screen.findByRole("switch", { name: /^Active Off:/ })).toBeChecked();
  });

  it("turning the group off sends is_active false, and an inactive group opens off so it can be turned back on", async () => {
    mount(group());
    fireEvent.click(await screen.findByRole("switch", { name: /^Active Off:/ }));
    save();
    await waitFor(() => expect(sent("PATCH", "/modifier-groups/g-1").length).toBeGreaterThan(0));
    expect((sent("PATCH", "/modifier-groups/g-1")[0].data as { is_active: boolean }).is_active).toBe(false);
  });

  it("an inactive group opens with the switch off", async () => {
    mount(group({ is_active: false }));
    expect(await screen.findByRole("switch", { name: /^Active Off:/ })).not.toBeChecked();
  });
});
