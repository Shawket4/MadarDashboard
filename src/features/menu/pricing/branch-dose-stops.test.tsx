/**
 * Pricing & availability › Named stops: a branch's own named stops on each
 * dose dial (P3).
 *
 * The requests are the real generated ones, caught at the transport. Pinned:
 * every dose group of the organisation is listed with where its stops come
 * from at this branch, in words, and how many drinks keep their own list
 * here too; "Give this branch its own stops" saves one
 * `PUT /branch-dose-stops/{bid}/{gid}` with the whole list; "Reset to the
 * organisation's" is one `DELETE`. A failed read says so without naming
 * items (the item matrix beside it is fine).
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BranchDoseStops, DoseStop } from "@/data/api/generated/models";

let held: string[] = [];
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useCan: (c: string) => held.includes(c) };
});

const ORG: DoseStop[] = [
  { label: "Sada", label_ar: "سادة", amount: 0 },
  { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
];
let own: DoseStop[] | null = null;
let drinksWithOwn = 0;
/** The list's read fails with this status. */
let failWith: number | null = null;
const list = (): BranchDoseStops[] => [
  {
    group_id: "g-espresso",
    group_name: "Espresso dose",
    rule: { min: 0, max: 20, step: 0.5, default: 7, decimals: 1, unit: "g", optional: false, stops: [] },
    stops: [],
    stops_source: "none",
    drinks_with_own: 0,
  },
  {
    group_id: "g-sugar",
    group_name: "Sugar",
    rule: { min: 0, max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", optional: true, stops: ORG },
    stops: own ?? ORG,
    stops_source: own ? "branch" : "organisation",
    drinks_with_own: drinksWithOwn,
  },
];
const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string) => calls.filter((c) => c.method === method && c.url === url);
const URL_SUGAR = "/branch-dose-stops/b-1/g-sugar";

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (method === "GET" && url === "/branch-dose-stops") {
      if (failWith) throw new AxiosError(String(failWith), "ERR_BAD_RESPONSE", undefined, undefined, { status: failWith, data: {} } as AxiosResponse);
      return (config.params as { branch_id: string }).branch_id === "b-1" ? list() : [];
    }
    if (method === "PUT" && url === URL_SUGAR) {
      own = (config.data as { stops: DoseStop[] }).stops;
      return list();
    }
    if (method === "DELETE" && url === URL_SUGAR) {
      own = null;
      return list();
    }
    return [];
  },
}));

const i18n = (await import("@/i18n")).default;
const { BranchDoseStopsPanel } = await import("./branch-dose-stops");

const mount = (branchId = "b-1") =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BranchDoseStopsPanel branchId={branchId} />
    </QueryClientProvider>,
  );
const card = (name: string) => screen.findByRole("region", { name });

beforeEach(async () => {
  held = ["menu.items.read", "menu.items.edit"];
  own = null;
  drinksWithOwn = 0;
  failWith = null;
  calls.length = 0;
  await i18n.changeLanguage("en");
});
// Mounted components follow a language switch: do it inside act.
afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage("en");
  });
});

describe("a branch's own named stops", () => {
  it("lists every dose group with where its stops come from here", async () => {
    mount();
    const sugar = await card("Sugar");
    expect(within(sugar).getByText("From the organisation")).toBeInTheDocument();
    expect(within(sugar).getByText("What this branch's dials show for drinks without their own stops.")).toBeInTheDocument();
    expect(within(await card("Espresso dose")).getByText("No named stops")).toBeInTheDocument();
    expect(sent("GET", "/branch-dose-stops")[0].params).toEqual({ branch_id: "b-1" });
  });

  it("says when drinks keep their own list here too", async () => {
    drinksWithOwn = 2;
    mount();
    expect(within(await card("Sugar")).getByText("2 drinks keep their own stops, at this branch too.")).toBeInTheDocument();
    expect(within(await card("Espresso dose")).queryByText(/keep their own/)).toBeNull();
  });

  it("gives the branch its own list in one PUT, and resets it in one DELETE", async () => {
    mount();
    const sugar = await card("Sugar");
    fireEvent.click(within(sugar).getByRole("button", { name: "Give this branch its own stops" }));
    fireEvent.click(within(within(sugar).getByRole("group", { name: "Named stops 1" })).getByRole("button", { name: "Remove this stop" }));
    fireEvent.click(within(sugar).getByRole("button", { name: "Save stops" }));
    await waitFor(() => expect(sent("PUT", URL_SUGAR)).toHaveLength(1));
    expect(sent("PUT", URL_SUGAR)[0].data).toEqual({ stops: [ORG[1]] });
    expect(await within(sugar).findByText("This branch")).toBeInTheDocument();

    fireEvent.click(within(sugar).getByRole("button", { name: "Reset to the organisation's" }));
    await waitFor(() => expect(sent("DELETE", URL_SUGAR)).toHaveLength(1));
    expect(await within(sugar).findByText("From the organisation")).toBeInTheDocument();
  });

  it("without the right to edit the menu, it is read only", async () => {
    held = ["menu.items.read"];
    own = [{ label: "Half", amount: 0.5 }];
    mount();
    const sugar = await card("Sugar");
    expect(within(sugar).getByText("This branch")).toBeInTheDocument();
    expect(within(sugar).queryByRole("button", { name: "Save stops" })).toBeNull();
    expect(within(sugar).queryByRole("button", { name: "Reset to the organisation's" })).toBeNull();
  });

  it("an organisation with no dose group says so", async () => {
    mount("b-other");
    expect(await screen.findByText("No named stops")).toBeInTheDocument();
  });

  it("a failed read says it could not load, not that items failed, and offers a retry", async () => {
    failWith = 500;
    mount();
    expect(await screen.findByText("Couldn't load this")).toBeInTheDocument();
    expect(screen.queryByText("Couldn't load items")).toBeNull();
    failWith = null;
    fireEvent.click(screen.getByRole("button", { name: /Retry|Try again/ }));
    expect(await card("Sugar")).toBeInTheDocument();
  });

  it("reads in Arabic, with the Arabic plural", async () => {
    await i18n.changeLanguage("ar");
    drinksWithOwn = 2;
    own = [{ label: "Half", amount: 0.5 }];
    mount();
    const sugar = await card("Sugar");
    expect(within(sugar).getByText("هذا الفرع")).toBeInTheDocument();
    expect(within(sugar).getByText("مشروبان يحتفظان بكمياتهما الخاصة، في هذا الفرع أيضًا.")).toBeInTheDocument();
  });
});
