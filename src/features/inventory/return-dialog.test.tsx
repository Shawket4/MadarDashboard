import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = vi.fn();

const PO = { id: "po1", branch_id: "b1", supplier_id: "s1", supplier_name: "Farm Fresh", status: "received", lines: [] };
const RECEIPT = {
  id: "r1", branch_id: "b1", is_return: false, received_at: "2026-12-08T07:00:00Z", received_by: "u1",
  lines: [{ id: "rl1", ingredient_name: "Whole milk", org_ingredient_id: "milk", quantity: 30, returned_qty: 6, unit_cost_exact: 3500, line_cost: 105000 }],
};
const customInstance = vi.fn((c: { url: string; method?: string }) => {
  if (c.url === "/purchasing/orders/po1") return Promise.resolve(PO);
  if (c.url === "/purchasing/orders/po1/receipts") return Promise.resolve([RECEIPT]);
  return Promise.resolve(c.method === "GET" ? [] : {});
});
vi.mock("@/data/api/custom-instance", () => ({ customInstance: (c: never) => customInstance(c) }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("./lib", () => ({ invalidateInventory: vi.fn() }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ReturnDialog } = await import("./return-dialog");

function renderDialog() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ReturnDialog open onOpenChange={vi.fn()} branchId="b1" poId="po1" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  customInstance.mockClear();
});

describe("ReturnDialog", () => {
  it("caps at received minus earlier returns and posts the receipt line and for_credit", async () => {
    renderDialog();
    const input = await screen.findByLabelText("Returned · Whole milk");
    // 30 received, 6 already returned: 24 left, at 35.00 each.
    expect(screen.getByText(/Can return up to 24/)).toBeTruthy();
    fireEvent.change(input, { target: { value: "25" } });
    expect((screen.getByRole("button", { name: /^Return/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(input, { target: { value: "6" } });
    expect(screen.getByText(/debit note for/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Return/ }));
    await waitFor(() => expect(customInstance.mock.calls.some(([c]) => c.method === "POST")).toBe(true));
    const post = customInstance.mock.calls.map(([c]) => c as unknown as { url: string; method: string; data: Record<string, unknown> }).find((c) => c.method === "POST")!;
    expect(post.url).toBe("/purchasing/branches/b1/returns");
    expect(post.data).toMatchObject({
      purchase_order_id: "po1",
      for_credit: true,
      lines: [{ org_ingredient_id: "milk", quantity: 6, receipt_line_id: "rl1" }],
    });
  });

  it("posts for_credit false for a replacement", async () => {
    renderDialog();
    fireEvent.change(await screen.findByLabelText("Returned · Whole milk"), { target: { value: "2" } });
    fireEvent.click(screen.getByLabelText(/Return for replacement/));
    fireEvent.click(screen.getByRole("button", { name: /^Return/ }));
    await waitFor(() => expect(customInstance.mock.calls.some(([c]) => c.method === "POST")).toBe(true));
    const post = customInstance.mock.calls.map(([c]) => c as unknown as { method: string; data: Record<string, unknown> }).find((c) => c.method === "POST")!;
    expect(post.data.for_credit).toBe(false);
  });
});
