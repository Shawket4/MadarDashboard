/**
 * Cash movement: one `client_ref` per movement across retries (sweep
 * FDASH-W2-11, the same rule as the Flutter dashboard). The server answers a
 * client_ref it has already seen with that movement, so Save after an answer
 * that never came is the same pay-out, never a second one. A movement with no
 * answer reads "Couldn't confirm the save — checking…".
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mutate = vi.fn();
vi.mock("./api", () => ({ useAddCashMovement: () => ({ mutate, isPending: false }) }));
const toastError = vi.fn();
vi.mock("@/components/ui/toast", () => ({ toast: { error: (m: string) => toastError(m), success: vi.fn() } }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CashMovementDialog } = await import("./cash-movement-dialog");

type Call = [{ tillId: string; data: { amount: number; note: string; client_ref?: string } }, { onSuccess: () => void; onError: (e: unknown) => void }];
const calls = () => mutate.mock.calls as Call[];

/** What the client gives a save that got no answer. */
function lostAnswer(): AxiosError {
  const e = new AxiosError("Network Error", "ERR_NETWORK", { headers: new AxiosHeaders(), method: "post", url: "/tills/t1/cash-movements" });
  (e as AxiosError & { saveUnconfirmed?: boolean }).saveUnconfirmed = true;
  return e;
}

beforeEach(() => {
  mutate.mockReset();
  toastError.mockReset();
});

async function fill(amount: string, note: string) {
  const a = screen.getByLabelText("Amount");
  await userEvent.clear(a);
  await userEvent.type(a, amount);
  const n = screen.getByLabelText("Notes");
  await userEvent.clear(n);
  await userEvent.type(n, note);
}
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("CashMovementDialog: Save again after no answer", () => {
  it("is the same movement: the same client_ref, and the words say it may be saved", async () => {
    mutate.mockImplementationOnce((_v, o: Call[1]) => o.onError(lostAnswer()));
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await fill("20", "Supplier");
    await save();
    expect(toastError).toHaveBeenCalledWith("Couldn't confirm the save — checking…");
    await save();
    expect(calls()).toHaveLength(2);
    const ref = calls()[0][0].data.client_ref;
    expect(ref).toMatch(/^[0-9a-f-]{36}$/);
    expect(calls()[1][0].data.client_ref).toBe(ref);
  });

  it("another amount is another movement: a new client_ref", async () => {
    mutate.mockImplementationOnce((_v, o: Call[1]) => o.onError(lostAnswer()));
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await fill("20", "Change");
    await save();
    await fill("25", "Change");
    await save();
    expect(calls()[1][0].data.client_ref).not.toBe(calls()[0][0].data.client_ref);
  });
});
