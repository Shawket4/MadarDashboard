import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const voidProductionOrder = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  voidProductionOrder: (...a: unknown[]) => voidProductionOrder(...a),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { VoidDialog } = await import("./void-dialog");

const order = { id: "po-14", reference: "PR-14", status: "done", unit: "pcs", good_qty: 18 } as never;

const mount = (onDone = vi.fn()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VoidDialog order={order} open onOpenChange={vi.fn()} onDone={onDone} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  voidProductionOrder.mockReset();
  voidProductionOrder.mockResolvedValue({ id: "po-14", status: "voided" });
});

describe("VoidDialog", () => {
  it("requires a note: the button stays off until one is typed", () => {
    mount();
    const confirm = screen.getByRole("button", { name: "Void and reverse" });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Why is it voided?"), { target: { value: "   " } });
    expect(confirm).toBeDisabled();
  });

  it("voids with the trimmed note", async () => {
    const onDone = vi.fn();
    mount(onDone);
    fireEvent.change(screen.getByLabelText("Why is it voided?"), { target: { value: " wrong flour " } });
    fireEvent.click(screen.getByRole("button", { name: "Void and reverse" }));
    await waitFor(() => expect(voidProductionOrder).toHaveBeenCalledWith("po-14", { note: "wrong flour" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });
});
