import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const customInstance = vi.fn((_config: unknown) => Promise.resolve({}));
vi.mock("@/data/api/custom-instance", () => ({ customInstance: (c: never) => customInstance(c) }));
vi.mock("./lib", async (orig) => ({ ...(await orig<object>()), invalidateInventory: vi.fn() }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { PriceLineDialog } = await import("./price-line-dialog");

const line = {
  id: "pl1", org_id: "org-1", supplier_id: "s1", org_ingredient_id: "flour", purchase_unit: "sack",
  units_per_purchase_unit: 50000, min_qty: 10, price_exact: 155000, lead_days: 1, priority: 1,
  valid_from: null, valid_to: null, supplier_code: null, is_active: true,
} as never;
const catalog = [{ id: "flour", name: "Flour", unit: "g", pack_unit: "sack", is_active: true, archived_at: null }] as never;
const suppliers = [{ id: "s1", name: "Delta Mills", is_active: true }] as never;

describe("PriceLineDialog", () => {
  it("sends the typed EGP price as exact piastres and only the changed fields", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <PriceLineDialog orgId="org-1" open onOpenChange={vi.fn()} suppliers={suppliers} catalog={catalog} line={line} />
      </QueryClientProvider>,
    );
    const price = screen.getByDisplayValue("1550");
    fireEvent.change(price, { target: { value: "1500.00" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(customInstance).toHaveBeenCalledOnce());
    const sent = (customInstance.mock.calls[0] as unknown as [{ url: string; method: string; data: unknown }])[0];
    expect(sent).toMatchObject({ url: "/purchasing/price-lines/pl1", method: "PATCH", data: { price_exact: 150000 } });
    expect(Object.keys(sent.data as object)).toEqual(["price_exact"]);
  });
});
