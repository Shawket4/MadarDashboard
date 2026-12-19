import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const previewProductionOrder = vi.fn();
const completeProductionOrder = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  previewProductionOrder: (...a: unknown[]) => previewProductionOrder(...a),
  completeProductionOrder: (...a: unknown[]) => completeProductionOrder(...a),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { fmtMoney } = await import("@/lib/format");
const { CompleteDialog } = await import("./complete-dialog");

const order = {
  id: "po-14", reference: "PR-14", status: "in_progress", output_name: "Chocolate cake", unit: "pcs", planned_qty: 20,
  started: { at: "2026-12-18T06:00:00Z", by: "u", by_name: "Omar" },
  inputs: [
    { org_ingredient_id: "flour", name: "Flour", unit: "kg", expected_qty: 5, actual_qty: 5, from_bom: true },
    { org_ingredient_id: "butter", name: "Butter", unit: "kg", expected_qty: 2, actual_qty: 2, from_bom: true },
  ],
} as never;

const preview = {
  planned_qty: 20, good_qty: 18, scrap_qty: 2, consumed_cost: 115000, extra_cost: 5000, total_cost: 120000,
  unit_cost: 6666.67, planned_unit_cost: 6000, cost_missing: false, yield_ratio: 0.9, scrap_rate: 0.1, shortfall_qty: 2,
  inputs: [
    { org_ingredient_id: "flour", name: "Flour", unit: "kg", expected_qty: 4.5, actual_qty: 5, variance: 0.5, on_hand: 200, short: 0 },
    { org_ingredient_id: "butter", name: "Butter", unit: "kg", expected_qty: 1.8, actual_qty: 2, variance: 0.2, on_hand: 5, short: 0 },
  ],
  warnings: [{ code: "OVERUSE", org_ingredient_id: "flour", name: "Flour", qty: 0.5 }],
};

const mount = (onDone = vi.fn()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CompleteDialog order={order} open onOpenChange={vi.fn()} onDone={onDone} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  previewProductionOrder.mockReset();
  completeProductionOrder.mockReset();
  previewProductionOrder.mockResolvedValue(preview);
  completeProductionOrder.mockResolvedValue({ order: { ...(order as object), status: "done", reference: "PR-14" }, warnings: preview.warnings });
});

describe("CompleteDialog", () => {
  it("shows the figures the preview returns once good is typed", async () => {
    mount();
    fireEvent.change(screen.getByLabelText("Good"), { target: { value: "18" } });
    fireEvent.change(screen.getByLabelText("Rejected"), { target: { value: "2" } });
    await waitFor(() => expect(previewProductionOrder).toHaveBeenCalled());
    const [id, body] = previewProductionOrder.mock.calls.at(-1)!;
    expect(id).toBe("po-14");
    expect(body).toMatchObject({ good_qty: 18, scrap_qty: 2 });
    // Batch cost, cost per unit against the planned one, yield against 100%.
    expect(await screen.findByText(fmtMoney(120000))).toBeInTheDocument();
    expect(screen.getByText(fmtMoney(6666.67))).toBeInTheDocument();
    expect(screen.getByText("90%")).toBeInTheDocument();
    expect(screen.getByText(/more than the recipe expects/)).toBeInTheDocument();
    expect(screen.getByText("Plan the shortfall as a new draft")).toBeInTheDocument();
  });

  it("does not call the preview, and cannot post, with no good output", () => {
    mount();
    expect(previewProductionOrder).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Confirm and post" })).toBeDisabled();
  });

  it("sends good, rejected, the changed inputs and a client_ref on Confirm and post", async () => {
    const onDone = vi.fn();
    mount(onDone);
    fireEvent.change(screen.getByLabelText("Good"), { target: { value: "18" } });
    fireEvent.change(screen.getByLabelText("Rejected"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Flour: Used"), { target: { value: "5.5" } });
    await screen.findByText(fmtMoney(120000));
    fireEvent.click(screen.getByRole("button", { name: "Confirm and post" }));
    await waitFor(() => expect(completeProductionOrder).toHaveBeenCalledTimes(1));
    const [id, body] = completeProductionOrder.mock.calls[0];
    expect(id).toBe("po-14");
    expect(body).toMatchObject({ good_qty: 18, scrap_qty: 2, inputs: [{ org_ingredient_id: "flour", actual_qty: 5.5 }], plan_shortfall: false });
    expect(body.client_ref).toMatch(/^[0-9a-f-]{36}$/);
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });
});
