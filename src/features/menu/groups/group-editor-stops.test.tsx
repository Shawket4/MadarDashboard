/**
 * The choice-group editor's named stops, optional switch and the sugar preset
 * (P3, Sash Coffee's Turkish-coffee sugar).
 *
 * The requests are the real generated ones, caught at the transport: the
 * preset only FILLS the form (nothing is sent until Save), Save is one
 * `PUT …/amount` carrying `optional` and the organisation's `stops` exactly
 * as the server stores them, a stop off the dial is refused beside its row
 * before the server is asked, and the server's 400 `DOSE_STOP_INVALID` reads
 * in words. The unit's Arabic word ("معلقة") is filled by the preset and
 * always sent (`""` clears it). Against a server from before named stops
 * (a stored rule with no `stops`, or `GET /dose-presets` answering 404),
 * none of these is offered or sent: it would drop them and answer 200.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { GroupAmount, GroupOptionOut, GroupOut } from "@/data/api/generated/models";

Element.prototype.scrollIntoView ??= () => {};

const confirm = vi.fn();
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => confirm }));

const option = (over: Partial<GroupOptionOut> = {}): GroupOptionOut => ({
  id: "o-1",
  name: "Sugar",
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
  name: "Sugar",
  name_translations: {},
  selection_type: "multi",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  sort: 0,
  is_active: true,
  legacy_addon_type: "extra",
  effect: "adds",
  options: [option()],
  ...over,
});

/** `GET /dose-presets`, as the server answers it (madar-shared `dose::sugar_preset`). */
const SUGAR: GroupAmount = {
  min: 0,
  max: 4,
  step: 0.5,
  default: 0,
  decimals: 1,
  unit: "tsp",
  unit_ar: "معلقة",
  optional: true,
  stops: [
    { label: "Sada", label_ar: "سادة", amount: 0 },
    { label: "Ala el-riha", label_ar: "ع الريحة", amount: 0.5 },
    { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
    { label: "Ziyada", label_ar: "زيادة", amount: 2 },
  ],
};

let refuse: AxiosError | null = null;
/** How `GET /dose-presets` answers: this server's list, or a refusal (404 = a server from before named stops). */
let presets: "answer" | number = "answer";
const refusal = (status: number) => new AxiosError(String(status), "ERR_BAD_REQUEST", undefined, undefined, { status, data: {} } as AxiosResponse);
const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string | RegExp) =>
  calls.filter((c) => c.method === method && (typeof url === "string" ? c.url === url : url.test(c.url ?? "")));

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (method === "GET" && url === "/dose-presets") {
      if (presets !== "answer") throw refusal(presets);
      return [{ key: "sugar", rule: SUGAR }];
    }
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
const optional = () => screen.getByRole("switch", { name: "Optional" });
const stopRow = (n: number) => screen.getByRole("group", { name: `Named stops ${n}` });
/** Type into one of the kit's number fields: it reads the text when it loses focus. */
const typeNumber = (field: HTMLElement, text: string) => {
  fireEvent.change(field, { target: { value: text } });
  fireEvent.blur(field);
};
const fillStop = (n: number, label: string, amount: string, ar = "") => {
  const r = within(stopRow(n));
  fireEvent.change(r.getByRole("textbox", { name: "Name" }), { target: { value: label } });
  if (ar) fireEvent.change(r.getByRole("textbox", { name: "Arabic name" }), { target: { value: ar } });
  typeNumber(r.getByRole("spinbutton", { name: "Amount" }), amount);
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
const putBody = () => sent("PUT", "/modifier-groups/g-1/amount")[0].data;

beforeEach(async () => {
  refuse = null;
  presets = "answer";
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

describe("the group editor: the standard sugar levels", () => {
  it("one button fills the dial, optional and the four stops; nothing is sent until Save", async () => {
    mount(group());
    fireEvent.click(await theSwitch());
    fireEvent.click(await screen.findByRole("button", { name: "Use the standard sugar levels" }));
    expect(screen.getByRole("spinbutton", { name: "Most" })).toHaveValue("4.0");
    expect(screen.getByRole("spinbutton", { name: "Step" })).toHaveValue("0.5");
    expect(screen.getByRole("spinbutton", { name: "Starts at" })).toHaveValue("0.0");
    expect(screen.getByLabelText("Unit")).toHaveValue("tsp");
    expect(screen.getByLabelText("Unit in Arabic")).toHaveValue("معلقة");
    expect(screen.getByRole("radio", { name: "One decimal" })).toBeChecked();
    expect(optional()).toBeChecked();
    expect(within(stopRow(3)).getByRole("textbox", { name: "Name" })).toHaveValue("Mazboot");
    expect(within(stopRow(3)).getByRole("textbox", { name: "Arabic name" })).toHaveValue("مظبوط");
    expect(within(stopRow(4)).getByRole("spinbutton", { name: "Amount" })).toHaveValue("2.0");
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);

    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toEqual(SUGAR);
  });

  it("the filled form can be changed before saving", async () => {
    mount(group());
    fireEvent.click(await theSwitch());
    fireEvent.click(await screen.findByRole("button", { name: "Use the standard sugar levels" }));
    fireEvent.click(within(stopRow(2)).getByRole("button", { name: "Remove this stop" }));
    fireEvent.click(optional());
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    const body = putBody() as GroupAmount;
    expect(body.optional).toBe(false);
    expect(body.stops?.map((s) => s.label)).toEqual(["Sada", "Mazboot", "Ziyada"]);
  });
});

describe("the group editor: the sugar button only where sugar makes sense", () => {
  const SUGAR_BUTTON = { name: "Use the standard sugar levels" };

  it("shows on a new dose", async () => {
    mount(null);
    fireEvent.click(await theSwitch());
    expect(await screen.findByRole("button", SUGAR_BUTTON)).toBeInTheDocument();
  });

  it.each(["tsp", " TSP ", "teaspoon", "معلقة", "ملعقة"])("shows on a stored dose whose unit is %j", async (unit) => {
    mount(group({ amount: { ...SUGAR, unit } }));
    expect(await screen.findByRole("button", SUGAR_BUTTON)).toBeInTheDocument();
  });

  it("is not shown on a stored dose in grams", async () => {
    mount(group({ amount: { ...SUGAR, unit: "g", unit_ar: "" } }));
    expect(await theSwitch()).toBeChecked();
    await screen.findByRole("switch", { name: "Optional" });
    expect(screen.queryByRole("button", SUGAR_BUTTON)).toBeNull();
  });
});

describe("the group editor: the unit's Arabic word", () => {
  const unitAr = () => screen.getByLabelText("Unit in Arabic");

  it("sits beside the unit with its placeholder and help, and a word typed is saved", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: true, stops: [] } }));
    await theSwitch();
    expect(unitAr()).toHaveValue("");
    expect(unitAr()).toHaveAttribute("placeholder", "معلقة");
    expect(unitAr()).toHaveAttribute("dir", "rtl");
    expect(unitAr()).toHaveAccessibleDescription("Arabic receipts and the Arabic menu read this word. Leave it empty to use the unit above.");
    fireEvent.change(unitAr(), { target: { value: " معلقة " } });
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toMatchObject({ unit: "tsp", unit_ar: "معلقة" });
  });

  it("reads the stored word, and emptying it sends \"\" (left out, the server would keep it)", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", unit_ar: "معلقة", optional: true, stops: [] } }));
    await theSwitch();
    expect(unitAr()).toHaveValue("معلقة");
    fireEvent.change(unitAr(), { target: { value: "" } });
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toHaveProperty("unit_ar", "");
  });

  it("a save that changes something else still carries the word", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", unit_ar: "معلقة", optional: true, stops: [] } }));
    await theSwitch();
    fireEvent.click(optional());
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toMatchObject({ optional: false, unit_ar: "معلقة" });
  });

  it("an unchanged word is not written again", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", unit_ar: "معلقة", optional: true, stops: [] } }));
    await theSwitch();
    save();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sent("PUT", /amount$/)).toHaveLength(0);
  });

  it("over 12 characters is refused beside the field before the server is asked", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: true, stops: [] } }));
    await theSwitch();
    fireEvent.change(unitAr(), { target: { value: "م".repeat(13) } });
    save();
    expect(await screen.findByText("12 characters at most.")).toBeInTheDocument();
    expect(sent("PUT", /amount$/)).toHaveLength(0);
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: true, stops: [] } }));
    await screen.findByRole("switch", { name: "يُباع بالكمية" });
    expect(screen.getByLabelText("الوحدة بالعربية")).toHaveAccessibleDescription(
      "تظهر هذه الكلمة في الإيصالات والقائمة بالعربية. اتركها فارغة لاستخدام الوحدة أعلاه.",
    );
  });
});

describe("the group editor: optional", () => {
  it("says what it means, and is saved in the rule", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: false, stops: [] } }));
    await theSwitch();
    expect(screen.getByText("Untouched means none: no line on the order.")).toBeInTheDocument();
    expect(optional()).not.toBeChecked();
    fireEvent.click(optional());
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toMatchObject({ optional: true, stops: [] });
  });

  it("suggests a start at 0 for an optional dose, without forcing it", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 1, decimals: 1, unit: "tsp", optional: true, stops: [] } }));
    await theSwitch();
    expect(screen.getByText(/Start an optional dose at 0/)).toBeInTheDocument();
    save();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    // Unchanged: nothing is written again.
    expect(sent("PUT", /amount$/)).toHaveLength(0);
  });

  it("no hint for a start at 0, nor for a dose that is not optional", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 1, decimals: 1, optional: false, stops: [] } }));
    await theSwitch();
    expect(screen.queryByText(/Start an optional dose at 0/)).not.toBeInTheDocument();
    typeNumber(screen.getByRole("spinbutton", { name: "Starts at" }), "0");
    fireEvent.click(optional());
    expect(screen.queryByText(/Start an optional dose at 0/)).not.toBeInTheDocument();
  });
});

describe("the group editor: the organisation's named stops", () => {
  it("adds rows and saves them least first, an empty Arabic name left out", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: false, stops: [] } }));
    await theSwitch();
    const add = screen.getByRole("button", { name: "Add a stop" });
    fireEvent.click(add);
    fillStop(1, "Mazboot", "1", "مظبوط");
    fireEvent.click(add);
    fillStop(2, "Sada", "0");
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect((putBody() as GroupAmount).stops).toEqual([
      { label: "Sada", amount: 0 },
      { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
    ]);
  });

  it("refuses a stop off the dial, unnamed or on another's amount, beside its row, before asking the server", async () => {
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: false, stops: [] } }));
    await theSwitch();
    const add = screen.getByRole("button", { name: "Add a stop" });
    fireEvent.click(add);
    fillStop(1, "Too much", "4.5");
    save();
    // The field itself refuses past the most, and so does the check.
    expect(await within(stopRow(1)).findByText("Must be between 0.0 and 4.0.")).toBeInTheDocument();
    fillStop(1, "", "0.7");
    save();
    expect(await within(stopRow(1)).findByText("Each stop needs a name.")).toBeInTheDocument();
    expect(within(stopRow(1)).getByText("Must be on the dial's step of 0.5.")).toBeInTheDocument();
    fillStop(1, "Half", "0.5");
    fireEvent.click(add);
    fillStop(2, "Also half", "0.5");
    save();
    expect(await within(stopRow(2)).findByText("Another stop is on this amount.")).toBeInTheDocument();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });

  it("checks the stops against the rule as it will be saved", async () => {
    mount(group({ amount: { ...SUGAR } }));
    await theSwitch();
    // Ziyada sits at 2: a dial cut to 1.5 no longer reaches it.
    typeNumber(screen.getByRole("spinbutton", { name: "Most" }), "1.5");
    save();
    expect(await within(stopRow(4)).findByText("Must be between 0.0 and 1.5.")).toBeInTheDocument();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });

  it("opens a group with its stops; an unchanged group writes nothing", async () => {
    mount(group({ amount: { ...SUGAR } }));
    await theSwitch();
    expect(within(stopRow(1)).getByRole("textbox", { name: "Name" })).toHaveValue("Sada");
    expect(optional()).toBeChecked();
    save();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sent("PUT", /amount$/)).toHaveLength(0);
  });

  it("removing every stop clears the organisation's ([] on the wire)", async () => {
    mount(group({ amount: { ...SUGAR, stops: [SUGAR.stops![2]] } }));
    await theSwitch();
    fireEvent.click(within(stopRow(1)).getByRole("button", { name: "Remove this stop" }));
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect((putBody() as GroupAmount).stops).toEqual([]);
  });

  it("at most 12: the add button stops there", async () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({ label: `S${i}`, amount: i * 0.5 }));
    mount(group({ amount: { min: 0, max: 10, step: 0.5, default: 0, decimals: 1, stops: twelve } }));
    await theSwitch();
    expect(screen.getByRole("button", { name: "Add a stop" })).toBeDisabled();
  });

  it("the server's DOSE_STOP_INVALID reads in words, in English and Arabic", async () => {
    refuse = new AxiosError("400", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      data: { code: "DOSE_STOP_INVALID", error: "Bad request: Each stop must be inside the dial's range and on its step" },
    } as AxiosResponse);
    mount(group({ amount: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, optional: false, stops: [] } }));
    await theSwitch();
    fireEvent.click(optional());
    save();
    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    // The 40-character limit is said too (N8).
    expect(vi.mocked(toast.error).mock.calls[0][0]).toMatch(/named stop must have a name of at most 40 characters, sit inside the dial's range/);
    const { getErrorMessage } = await import("@/data/api/errors");
    await act(async () => {
      await i18n.changeLanguage("ar");
    });
    expect(getErrorMessage(refuse)).toMatch(/للكمية المسمّاة اسم لا يزيد على 40 حرفًا/);
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount(group({ amount: { ...SUGAR } }));
    expect(await screen.findByRole("switch", { name: "اختيارية" })).toBeChecked();
    expect(await screen.findByRole("button", { name: "استخدم مستويات السكر المعتادة" })).toBeInTheDocument();
    expect(screen.getByText("الكميات المسمّاة")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "إضافة كمية مسمّاة" })).toBeInTheDocument();
  });
});

describe("the group editor against a server from before named stops (the dashboard released first)", () => {
  /** A dose as an older server stores and answers it: no `optional`, no `stops`, no `unit_ar`. */
  const OLD = { min: 0, max: 20, step: 1, default: 14, decimals: 0, unit: "g" };
  const noneOffered = () => {
    expect(screen.queryByRole("switch", { name: "Optional" })).toBeNull();
    expect(screen.queryByText("Named stops")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a stop" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Use the standard sugar levels" })).toBeNull();
    expect(screen.queryByLabelText("Unit in Arabic")).toBeNull();
    // The rule's own fields are all there.
    expect(screen.getByRole("spinbutton", { name: "Most" })).toBeInTheDocument();
    expect(screen.getByLabelText("Unit")).toBeInTheDocument();
  };

  it("a stored rule with no stops: none of them offered, and a save sends the rule alone", async () => {
    mount(group({ amount: OLD }));
    expect(await theSwitch()).toBeChecked();
    noneOffered();
    // Its rule is enough to know: the server is not asked for its presets.
    expect(sent("GET", "/dose-presets")).toHaveLength(0);
    typeNumber(screen.getByRole("spinbutton", { name: "Most" }), "22");
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toEqual({ ...OLD, max: 22 });
  });

  it("an unchanged stored rule writes nothing", async () => {
    mount(group({ amount: OLD }));
    await theSwitch();
    save();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sent("PUT", /amount$/)).toHaveLength(0);
  });

  it("a group made a dose here: /dose-presets answers 404, so none of them, and the rule alone is sent", async () => {
    presets = 404;
    mount(group());
    fireEvent.click(await theSwitch());
    await waitFor(() => expect(sent("GET", "/dose-presets")).toHaveLength(1));
    noneOffered();
    typeNumber(screen.getByRole("spinbutton", { name: "Most" }), "20");
    typeNumber(screen.getByRole("spinbutton", { name: "Starts at" }), "14");
    fireEvent.change(screen.getByLabelText("Unit"), { target: { value: "g" } });
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toEqual(OLD);
    expect(putBody()).not.toHaveProperty("optional");
    expect(putBody()).not.toHaveProperty("stops");
    expect(putBody()).not.toHaveProperty("unit_ar");
    // Long after the 404 came back: still none of them.
    noneOffered();
  });

  it("a group made a dose here on this server: /dose-presets answers, so all of them", async () => {
    mount(group());
    fireEvent.click(await theSwitch());
    expect(await screen.findByRole("switch", { name: "Optional" })).toBeInTheDocument();
    expect(screen.getByText("Named stops")).toBeInTheDocument();
    expect(screen.getByLabelText("Unit in Arabic")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Use the standard sugar levels" })).toBeInTheDocument();
  });

  it("any other refusal of /dose-presets is a server that has the route: the controls stay, without the preset", async () => {
    presets = 500;
    mount(group());
    fireEvent.click(await theSwitch());
    expect(await screen.findByRole("switch", { name: "Optional" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use the standard sugar levels" })).toBeNull();
    fireEvent.click(optional());
    typeNumber(screen.getByRole("spinbutton", { name: "Most" }), "4");
    typeNumber(screen.getByRole("spinbutton", { name: "Starts at" }), "0");
    save();
    await waitFor(() => expect(sent("PUT", "/modifier-groups/g-1/amount")).toHaveLength(1));
    expect(putBody()).toMatchObject({ optional: true, stops: [], unit_ar: "" });
  });
});
