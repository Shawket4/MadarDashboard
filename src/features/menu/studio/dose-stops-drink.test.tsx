/**
 * Menu Studio › a dose group's card: this drink's own named stops (P3).
 *
 * The requests are the real generated ones, caught at the transport. Pinned:
 * where the dial's stops come from is said in words; "Give this drink its own
 * stops" starts from what is shown and Save is one
 * `PUT /menu-items/{id}/doses/{gid}/stops` with the whole list; "Remove this
 * drink's own stops" (which says where the dial then falls back to) is one
 * `DELETE` of it; either refreshes every branch's Named stops (its count of
 * drinks with their own); a stop off the dial is refused beside its row
 * before the server is asked; the server's `DOSE_STOP_INVALID` reads in
 * words. A server from before named stops (no `stops_source`) shows nothing.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { DoseStop, ItemDose } from "@/data/api/generated/models";

const RULE = { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: true };
const ORG: DoseStop[] = [
  { label: "Sada", label_ar: "سادة", amount: 0 },
  { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
];

/** The server's answer for the item: the drink's own list, else the organisation's. */
let own: DoseStop[] | null = null;
let orgStops: DoseStop[] = ORG;
let refuse: AxiosError | null = null;
/** A server from before named stops: its doses carry no `stops` or `stops_source`. */
let older = false;
const dose = (): ItemDose => ({
  group_id: "g-sugar",
  group_name: "Sugar",
  option_id: "o-sugar",
  option_name: "Sugar",
  rule: { ...RULE, stops: orgStops },
  by_size: {},
  max_by_size: {},
  doubles_up: false,
  ...(older
    ? {}
    : {
        stops: own ?? orgStops,
        stops_source: own ? "drink" : orgStops.length ? "organisation" : "none",
      }),
});
const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string) => calls.filter((c) => c.method === method && c.url === url);
const STOPS_URL = "/menu-items/m-1/doses/g-sugar/stops";

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (method === "GET" && url === "/menu-items/m-1/doses") return [dose()];
    if (url === STOPS_URL && method === "PUT") {
      if (refuse) throw refuse;
      own = (config.data as { stops: DoseStop[] }).stops;
      return [dose()];
    }
    if (url === STOPS_URL && method === "DELETE") {
      own = null;
      return [dose()];
    }
    if (method === "GET" && url === "/branch-dose-stops") return [];
    return [];
  },
}));

const i18n = (await import("@/i18n")).default;
const { useGetMenuItemDoses, useListBranchDoseStops } = await import("@/data/api/generated/api");
const { DoseStopsForDrink } = await import("./dose-stops-drink");

/** The studio's card in miniature: the item's doses, read and kept in the query cache. */
function Card({ readOnly = false }: { readOnly?: boolean }) {
  const q = useGetMenuItemDoses("m-1");
  const d = q.data?.[0];
  return d ? <DoseStopsForDrink itemId="m-1" dose={d} readOnly={readOnly} /> : null;
}
/** A branch's Named stops tab, open in the same app (its "N drinks keep their own stops"). */
function BranchTab() {
  useListBranchDoseStops({ branch_id: "b-1" });
  return null;
}
const mount = (readOnly = false) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Card readOnly={readOnly} />
      <BranchTab />
    </QueryClientProvider>,
  );
const row = (n: number) => screen.getByRole("group", { name: `Named stops ${n}` });
const typeNumber = (field: HTMLElement, text: string) => {
  fireEvent.change(field, { target: { value: text } });
  fireEvent.blur(field);
};

beforeEach(async () => {
  own = null;
  older = false;
  orgStops = ORG;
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

describe("a drink's own named stops", () => {
  it("shows the organisation's, says so, and offers the drink its own", async () => {
    mount();
    expect(await screen.findByText("From the organisation")).toBeInTheDocument();
    expect(screen.getByText("Sada 0.0 tsp · Mazboot 1.0 tsp")).toBeInTheDocument();
    expect(screen.getByText("This drink's own stops win at every branch.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove this drink's own stops" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Named stops 1" })).toBeNull();
  });

  it("starts its own from what is shown, and saves the whole list in one PUT", async () => {
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Give this drink its own stops" }));
    expect(within(row(2)).getByRole("textbox", { name: "Name" })).toHaveValue("Mazboot");
    fireEvent.click(screen.getByRole("button", { name: "Add a stop" }));
    fireEvent.change(within(row(3)).getByRole("textbox", { name: "Name" }), { target: { value: "Ziyada" } });
    fireEvent.change(within(row(3)).getByRole("textbox", { name: "Arabic name" }), { target: { value: "زيادة" } });
    typeNumber(within(row(3)).getByRole("spinbutton", { name: "Amount" }), "2");
    fireEvent.click(screen.getByRole("button", { name: "Save stops" }));
    await waitFor(() => expect(sent("PUT", STOPS_URL)).toHaveLength(1));
    expect(sent("PUT", STOPS_URL)[0].data).toEqual({ stops: [...ORG, { label: "Ziyada", label_ar: "زيادة", amount: 2 }] });
    // The answer is the item's doses again: the card now says the list is the drink's.
    expect(await screen.findByText("This drink")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove this drink's own stops" })).toBeInTheDocument();
    expect(sent("GET", "/menu-items/m-1/doses")).toHaveLength(1);
    // Every branch's Named stops is read again: this drink now keeps its own there too (N4).
    await waitFor(() => expect(sent("GET", "/branch-dose-stops")).toHaveLength(2));
  });

  it("an own empty list is a list: this drink names none", async () => {
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Give this drink its own stops" }));
    fireEvent.click(within(row(2)).getByRole("button", { name: "Remove this stop" }));
    fireEvent.click(within(row(1)).getByRole("button", { name: "Remove this stop" }));
    fireEvent.click(screen.getByRole("button", { name: "Save stops" }));
    await waitFor(() => expect(sent("PUT", STOPS_URL)).toHaveLength(1));
    expect(sent("PUT", STOPS_URL)[0].data).toEqual({ stops: [] });
  });

  it("Cancel drops an unsaved own list and sends nothing", async () => {
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Give this drink its own stops" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Give this drink its own stops" })).toBeInTheDocument();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });

  it("\"Remove this drink's own stops\" says where the dial falls back to, and is one DELETE", async () => {
    own = [{ label: "Half", amount: 0.5 }];
    mount();
    expect(await screen.findByText("This drink")).toBeInTheDocument();
    expect(within(row(1)).getByRole("textbox", { name: "Name" })).toHaveValue("Half");
    // Not "Reset to the organisation's": a branch with its own list comes first (N3).
    expect(screen.queryByRole("button", { name: "Reset to the organisation's" })).toBeNull();
    const remove = screen.getByRole("button", { name: "Remove this drink's own stops" });
    expect(remove).toHaveAccessibleDescription("The drink then shows the branch's stops where a branch has its own, else the organisation's.");
    await waitFor(() => expect(sent("GET", "/branch-dose-stops")).toHaveLength(1));
    fireEvent.click(remove);
    await waitFor(() => expect(sent("DELETE", STOPS_URL)).toHaveLength(1));
    expect(await screen.findByText("From the organisation")).toBeInTheDocument();
    expect(screen.queryByText(/The drink then shows the branch's stops/)).toBeNull();
    await waitFor(() => expect(sent("GET", "/branch-dose-stops")).toHaveLength(2));
  });

  it("refuses a stop off the dial beside its row, before asking the server", async () => {
    own = [{ label: "Half", amount: 0.5 }];
    mount();
    typeNumber(within(await screen.findByRole("group", { name: "Named stops 1" })).getByRole("spinbutton", { name: "Amount" }), "0.7");
    fireEvent.click(screen.getByRole("button", { name: "Save stops" }));
    expect(await within(row(1)).findByText("Must be on the dial's step of 0.5.")).toBeInTheDocument();
    expect(sent("PUT", STOPS_URL)).toHaveLength(0);
  });

  it("the server's DOSE_STOP_INVALID reads in words", async () => {
    refuse = new AxiosError("400", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      data: { code: "DOSE_STOP_INVALID", error: "Bad request: Two stops cannot sit on the same amount" },
    } as AxiosResponse);
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Give this drink its own stops" }));
    fireEvent.click(screen.getByRole("button", { name: "Save stops" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    expect(vi.mocked(toast.error).mock.calls[0][0]).toMatch(/named stop must have a name/);
  });

  it("no list anywhere reads as none", async () => {
    orgStops = [];
    mount();
    expect(await screen.findByText("No named stops")).toBeInTheDocument();
  });

  it("read-only: no way to change it", async () => {
    own = [{ label: "Half", amount: 0.5 }];
    mount(true);
    expect(await screen.findByText("This drink")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save stops" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove this drink's own stops" })).toBeNull();
    expect(screen.queryByText(/The drink then shows the branch's stops/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a stop" })).toBeNull();
  });

  it("a server from before named stops: no stops card at all", async () => {
    older = true;
    mount();
    await waitFor(() => expect(sent("GET", "/menu-items/m-1/doses")).toHaveLength(1));
    // Give the answer a moment to land, then: nothing to show, nothing to press.
    await waitFor(() => expect(sent("GET", "/branch-dose-stops")).toHaveLength(1));
    expect(screen.queryByText("Named stops")).toBeNull();
    expect(screen.queryByText("No named stops")).toBeNull();
    expect(screen.queryByRole("button", { name: "Give this drink its own stops" })).toBeNull();
  });

  it("reads in Arabic, the stops by their Arabic names", async () => {
    await i18n.changeLanguage("ar");
    mount();
    expect(await screen.findByText("من المؤسسة")).toBeInTheDocument();
    expect(screen.getByText(/سادة .* · مظبوط/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "كميات مسمّاة خاصة بهذا المشروب" })).toBeInTheDocument();
  });

  it("the remove button reads in Arabic, with its help", async () => {
    await i18n.changeLanguage("ar");
    own = [{ label: "Half", amount: 0.5 }];
    mount();
    const remove = await screen.findByRole("button", { name: "إزالة الكميات الخاصة بهذا المشروب" });
    expect(remove).toHaveAccessibleDescription("يعرض المشروب بعدها كميات الفرع إن كانت للفرع كميات خاصة، وإلا فكميات المؤسسة.");
  });
});
