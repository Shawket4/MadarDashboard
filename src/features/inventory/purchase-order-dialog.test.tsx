/**
 * Purchase orders remember the last price: a new line's total defaults to the
 * last price paid for the ingredient (the chosen supplier's, else any
 * supplier's) × the quantity, with a hint saying where it came from. A total
 * someone typed is never overwritten, and changing the supplier re-defaults
 * only the untouched lines.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import type { LastPrice } from "@/data/api/generated/models";

// jsdom has no layout: cmdk scrolls the active option into view on open.
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = vi.fn();

const lastPrice = (over: Partial<LastPrice> & Pick<LastPrice, "org_ingredient_id" | "prices">): LastPrice => ({
  source: "supplier",
  supplier_id: "s1",
  supplier_name: "Alpha",
  po_id: "po-1",
  po_status: "received",
  received: true,
  ordered_at: "2026-10-10T10:00:00Z",
  received_at: "2026-10-12T10:00:00Z",
  unit: "kg",
  unit_price: over.prices[0]?.unit_price ?? 0,
  ...over,
});

/** What the server remembers: Alpha sold flour at 45.00/kg; nobody sold
 *  sugar to Alpha; Beta never sold flour, so it falls back to Gamma's 50.00/kg. */
const LAST: Record<string, LastPrice[]> = {
  s1: [lastPrice({ org_ingredient_id: "flour", prices: [{ unit: "g", unit_price: 4.5 }, { unit: "kg", unit_price: 4500 }] })],
  s2: [
    lastPrice({
      org_ingredient_id: "flour",
      source: "any",
      supplier_id: "s3",
      supplier_name: "Gamma",
      prices: [{ unit: "g", unit_price: 5 }, { unit: "kg", unit_price: 5000 }],
    }),
    lastPrice({ org_ingredient_id: "sugar", supplier_id: "s2", supplier_name: "Beta", prices: [{ unit: "g", unit_price: 6 }] }),
  ],
};

const BRANCHES = [
  { id: "f1", name: "Main Factory", kind: "warehouse", produces: true, is_active: true },
  { id: "w1", name: "Cold Store", kind: "warehouse", produces: false, is_active: true },
  { id: "b1", name: "Zamalek", kind: "branch", is_active: true },
];

const customInstance = vi.fn((config: { url: string; params?: { supplier_id?: string } }) => {
  if (config.url === "/branches") return Promise.resolve(BRANCHES);
  if (config.url === "/purchasing/orgs/org-1/last-prices") {
    return Promise.resolve(LAST[config.params?.supplier_id ?? ""] ?? []);
  }
  return Promise.resolve({});
});
vi.mock("@/data/api/custom-instance", () => ({ customInstance: (c: never) => customInstance(c) }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { PurchaseOrderDialog } = await import("./purchase-order-dialog");

const ingredient = (id: string, name: string) =>
  ({ id, name, unit: "g", cost_per_unit: 3, is_active: true, archived_at: null }) as never;
const catalog = [ingredient("flour", "Flour"), ingredient("sugar", "Sugar")];
const suppliers = [
  { id: "s1", name: "Alpha", is_active: true },
  { id: "s2", name: "Beta", is_active: true },
] as never;

function renderDialog() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <PurchaseOrderDialog
        branchId="b1"
        open
        onOpenChange={vi.fn()}
        suppliers={suppliers}
        catalog={catalog}
        prefillSupplierId="s1"
        prefillLines={[
          { org_ingredient_id: "flour", quantity_ordered: 2000 },
          { org_ingredient_id: "sugar", quantity_ordered: 1000 },
        ]}
      />
    </QueryClientProvider>,
  );
}

const hints = () => screen.queryAllByTestId("po-line-last-price");

describe("PurchaseOrderDialog: the last price is the default", () => {
  it("prefills from the supplier's last price, with a hint; no last price keeps the catalog estimate", async () => {
    renderDialog();
    // Flour: 4.5 piastres a gram × 2000 g (the catalog would say 60.00).
    expect(await screen.findByDisplayValue("90.00")).toBeInTheDocument();
    expect(customInstance).toHaveBeenCalledWith(
      expect.objectContaining({ url: "/purchasing/orgs/org-1/last-prices", params: { supplier_id: "s1" } }),
    );
    const [hint] = hints();
    expect(hints()).toHaveLength(1);
    expect(hint).toHaveTextContent(/Last: EGP 0\.045 \/ g · /);
    expect(hint).not.toHaveTextContent("another supplier");
    // Sugar: Alpha never sold it, so the catalog's 3 piastres a gram × 1000 g.
    expect(screen.getByDisplayValue("30.00")).toBeInTheDocument();
  });

  it("never overwrites a typed total; a new supplier re-defaults only the untouched lines", async () => {
    renderDialog();
    await screen.findByDisplayValue("90.00");
    // Type sugar's total by hand.
    fireEvent.change(screen.getByDisplayValue("30.00"), { target: { value: "70" } });
    expect(screen.getByDisplayValue("70")).toBeInTheDocument();

    // Switch the supplier to Beta.
    fireEvent.click(screen.getAllByRole("combobox")[0]);
    fireEvent.click(await screen.findByText("Beta"));

    // Flour (untouched) follows: Beta never sold it, so Gamma's 5 piastres a
    // gram × 2000 g, marked as from another supplier.
    expect(await screen.findByDisplayValue("100.00")).toBeInTheDocument();
    await waitFor(() => expect(hints()[0]).toHaveTextContent("from another supplier"));
    expect(hints()[0]).toHaveTextContent(/Last: EGP 0\.05 \/ g/);
    // Sugar keeps what was typed, though Beta has a last price for it.
    expect(screen.getByDisplayValue("70")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("60.00")).toBeNull();
    // Its hint still says what Beta charged last.
    expect(within(hints()[1]).getByText(/Last: EGP 0\.06 \/ g/)).toBeInTheDocument();
  });

  it("changing the quantity re-defaults an untouched total from the last price", async () => {
    renderDialog();
    fireEvent.change(await screen.findByDisplayValue("2000"), { target: { value: "500" } });
    expect(await screen.findByDisplayValue("22.50")).toBeInTheDocument();
  });
});

/**
 * A line with an ingredient and a quantity but no total (no catalog cost and
 * no last price to estimate it from) was silently left out of the order:
 * "Place order" stayed enabled, the PO went out without it, and the supplier
 * was never asked for it (sweep WEB-18). It now holds the order and says so.
 */
describe("PurchaseOrderDialog: a line without a total", () => {
  const withSalt = () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={qc}>
        <PurchaseOrderDialog
          branchId="b1"
          open
          onOpenChange={vi.fn()}
          suppliers={suppliers}
          catalog={[...catalog, { ...(ingredient("salt", "Salt") as object), cost_per_unit: null } as never]}
          prefillSupplierId="s1"
          prefillLines={[
            { org_ingredient_id: "flour", quantity_ordered: 2000 },
            { org_ingredient_id: "salt", quantity_ordered: 500 },
          ]}
        />
      </QueryClientProvider>,
    );
  };
  const posted = () => customInstance.mock.calls.filter(([c]) => (c as { method?: string }).method === "POST");

  it("is never dropped: Place order waits for its total, and the line says what is missing", async () => {
    customInstance.mockClear();
    withSalt();
    expect(await screen.findByDisplayValue("90.00")).toBeInTheDocument(); // flour, from the last price
    const place = screen.getByRole("button", { name: "Place order" });
    expect(place).toBeDisabled();
    fireEvent.click(place);
    expect(posted()).toEqual([]);
    expect(screen.getByText("Enter this line's total")).toBeInTheDocument();
  });

  it("goes out with every line once the total is typed", async () => {
    customInstance.mockClear();
    withSalt();
    await screen.findByDisplayValue("90.00");
    const totals = screen.getAllByLabelText("Line total (EGP)");
    fireEvent.change(totals[1], { target: { value: "12.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Place order" }));
    await waitFor(() => expect(posted()).toHaveLength(1));
    const body = (posted()[0][0] as unknown as { data: { lines: { org_ingredient_id: string; line_cost: number }[] } }).data;
    expect(body.lines.map((l) => [l.org_ingredient_id, l.line_cost])).toEqual([["flour", 9000], ["salt", 1250]]);
  });
});

describe("PurchaseOrderDialog: Deliver to", () => {
  const posted = () => customInstance.mock.calls.filter(([c]) => (c as { method?: string }).method === "POST");
  const withFinishedGood = (props: Record<string, unknown>) => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={qc}>
        <PurchaseOrderDialog
          open
          onOpenChange={vi.fn()}
          suppliers={suppliers}
          // A finished good (producible) is as buyable as a raw material.
          catalog={[{ ...(ingredient("cake", "Cake") as object), is_producible: true } as never]}
          prefillSupplierId="s1"
          prefillLines={[{ org_ingredient_id: "cake", quantity_ordered: 400 }]}
          {...props}
        />
      </QueryClientProvider>,
    );
  };

  it("groups Factories, Warehouses and Branches", async () => {
    withFinishedGood({ branchId: "b1" });
    fireEvent.click(screen.getByRole("combobox", { name: "Deliver to" }));
    expect(await screen.findByText("Factories")).toBeInTheDocument();
    expect(screen.getByText("Warehouses")).toBeInTheDocument();
    expect(screen.getByText("Branches")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Main Factory" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Cold Store" })).toBeInTheDocument();
  });

  it("under All branches Save waits for a place, then posts to the chosen one", async () => {
    customInstance.mockClear();
    withFinishedGood({ branchId: null, prefillSupplierId: "s1" });
    await screen.findByDisplayValue("12.00");
    const place = screen.getByRole("button", { name: "Place order" });
    expect(place).toBeDisabled();
    fireEvent.click(screen.getByRole("combobox", { name: "Deliver to" }));
    fireEvent.click(await screen.findByRole("option", { name: "Cold Store" }));
    await waitFor(() => expect(place).not.toBeDisabled());
    fireEvent.click(place);
    await waitFor(() => expect(posted()).toHaveLength(1));
    expect((posted()[0][0] as { url: string }).url).toBe("/purchasing/branches/w1/orders");
  });

  it("a finished good is pickable and its line goes out", async () => {
    customInstance.mockClear();
    withFinishedGood({ branchId: "b1" });
    expect(await screen.findByDisplayValue("12.00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Place order" }));
    await waitFor(() => expect(posted()).toHaveLength(1));
    const body = (posted()[0][0] as unknown as { data: { lines: { org_ingredient_id: string }[] } }).data;
    expect(body.lines.map((l) => l.org_ingredient_id)).toEqual(["cake"]);
  });
});
