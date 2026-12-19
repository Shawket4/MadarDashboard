import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createProductionOrder = vi.fn();
const bom = {
  id: "bom-2", version: 2, output_qty: 20, extra_cost_per_batch: 5000,
  lines: [
    { org_ingredient_id: "flour", name: "Flour", unit: "kg", quantity: 5, unit_cost: 3000 },
    { org_ingredient_id: "butter", name: "Butter", unit: "kg", quantity: 2, unit_cost: 25000 },
  ],
};

vi.mock("@/data/api/generated/api", () => ({
  createProductionOrder: (...a: unknown[]) => createProductionOrder(...a),
  useListProductionProducts: () => ({
    data: [{ org_ingredient_id: "cake", name: "Chocolate cake", unit: "pcs", is_producible: true, versions: 2, active_bom: { id: "bom-2", version: 2, output_qty: 20 } }],
    isLoading: false,
  }),
  useGetProductionBom: () => ({ data: bom }),
  useListBranchStock: () => ({ data: [
    { org_ingredient_id: "flour", on_hand: 200 },
    { org_ingredient_id: "butter", on_hand: 0.8 },
  ] }),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { fmtMoney } = await import("@/lib/format");
const { OrderDialog } = await import("./order-dialog");

const mount = (onDone = vi.fn()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <OrderDialog open onOpenChange={vi.fn()} orgId="org-1" factoryId="fac-1" defaultProductId="cake" onDone={onDone} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  createProductionOrder.mockReset();
  createProductionOrder.mockResolvedValue({ id: "po-1", reference: "PR-14" });
});

describe("OrderDialog", () => {
  it("previews the recipe scaled to the quantity against what the factory holds, with the planned cost", () => {
    mount();
    fireEvent.change(screen.getByLabelText("Quantity"), { target: { value: "10" } });
    // 10 of a batch of 20: flour 2.5 kg, butter 1 kg (0.8 on hand -> short 0.2).
    expect(screen.getByText("Flour")).toBeInTheDocument();
    expect(screen.getByText(/short 0\.2/)).toBeInTheDocument();
    // ingredients 2.5 x 3000 + 1 x 25000 = 32500; extra 5000 x 10 / 20 = 2500; batch 35000
    expect(screen.getByText(fmtMoney(32500))).toBeInTheDocument();
    expect(screen.getByText(fmtMoney(2500))).toBeInTheDocument();
    expect(screen.getByText(fmtMoney(35000))).toBeInTheDocument();
  });

  it("posts the product, quantity, due date and a client_ref to the factory location", async () => {
    const onDone = vi.fn();
    mount(onDone);
    fireEvent.change(screen.getByLabelText("Quantity"), { target: { value: "20" } });
    fireEvent.change(screen.getByLabelText("Due"), { target: { value: "2026-12-18" } });
    fireEvent.click(screen.getByRole("button", { name: "Create order" }));
    await waitFor(() => expect(createProductionOrder).toHaveBeenCalledTimes(1));
    const [branch, body] = createProductionOrder.mock.calls[0];
    expect(branch).toBe("fac-1");
    expect(body).toMatchObject({ output_item_id: "cake", planned_qty: 20, due_date: "2026-12-18" });
    expect(body.client_ref).toMatch(/^[0-9a-f-]{36}$/);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith({ id: "po-1", reference: "PR-14" }));
  });

  it("cannot be created without a quantity", () => {
    mount();
    expect(screen.getByRole("button", { name: "Create order" })).toBeDisabled();
  });
});
