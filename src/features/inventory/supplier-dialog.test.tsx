/**
 * B1 / W9 (inventory-purchasing): the backend now clears a supplier's contact
 * field on null or blank, so a field emptied in the dialog must reach the
 * PATCH as null, not be left out (absent means "leave as is").
 *
 * D2 (purchasing): with the org's payables module on the dialog also holds
 * code, tax id, address, lead time, payment terms, bank details and notes;
 * with it off the dialog is exactly what it always was.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const customInstance = vi.fn((config: { url: string }) =>
  Promise.resolve(config.url.endsWith("/payment-terms") ? [{ id: "pt1", name: "15 days", is_active: true }] : {}),
);
vi.mock("@/data/api/custom-instance", () => ({ customInstance: (...a: unknown[]) => customInstance(...(a as [never])) }));
vi.mock("./lib", () => ({ invalidateInventory: vi.fn() }));
let modules: string[] = ["inventory"];
vi.mock("@/hooks/use-org-modules", () => ({ useOrgModules: () => modules }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { SupplierDialog } = await import("./supplier-dialog");

const supplier = { id: "s1", org_id: "org-1", name: "Nile Dairy", contact_name: "Ali", email: "ali@nile.eg", phone: "0100", is_active: true } as never;

function renderDialog(s: unknown = supplier) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <SupplierDialog orgId="org-1" open onOpenChange={vi.fn()} supplier={s as never} />
    </QueryClientProvider>,
  );
}

const writes = () => customInstance.mock.calls.filter(([c]) => (c as { method?: string }).method !== "GET" && (c as { method?: string }).method !== undefined);

beforeEach(() => {
  customInstance.mockClear();
  modules = ["inventory"];
});

describe("SupplierDialog (W9, B1)", () => {
  it("sends a cleared contact, email and phone as null, and trims what is kept", async () => {
    renderDialog();
    fireEvent.change(screen.getByDisplayValue("Nile Dairy"), { target: { value: "  Nile Dairy Co " } });
    fireEvent.change(screen.getByDisplayValue("Ali"), { target: { value: "" } });
    fireEvent.change(screen.getByDisplayValue("ali@nile.eg"), { target: { value: "   " } });
    fireEvent.change(screen.getByDisplayValue("0100"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    const sent = writes()[0][0] as { url: string; method: string; data: Record<string, unknown> };
    expect(sent).toMatchObject({
      url: "/purchasing/suppliers/s1",
      method: "PATCH",
      data: { name: "Nile Dairy Co", contact_name: null, email: null, phone: null, is_active: true },
    });
    // Payables off: none of the new fields is sent.
    for (const k of ["code", "tax_id", "address", "lead_days", "payment_term_id", "bank_details", "notes"]) {
      expect(sent.data).not.toHaveProperty(k);
    }
  });

  it("hides the payables fields while the module is off", () => {
    renderDialog();
    expect(screen.queryByLabelText("Supplier code")).toBeNull();
    expect(screen.queryByLabelText("Tax registration number")).toBeNull();
    expect(screen.queryByLabelText("Bank details")).toBeNull();
  });
});

describe("SupplierDialog (D2 payables fields)", () => {
  beforeEach(() => {
    modules = ["inventory", "payables"];
  });

  it("sends the new fields when a supplier is created", async () => {
    renderDialog(null);
    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "Delta Mills" } });
    fireEvent.change(screen.getByLabelText("Supplier code"), { target: { value: " DM-1 " } });
    fireEvent.change(screen.getByLabelText("Tax registration number"), { target: { value: "123-456" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Cairo" } });
    fireEvent.change(screen.getByLabelText("Lead time (days)"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Bank details"), { target: { value: "CIB 1234" } });
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "Call first" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect((writes()[0][0] as unknown as { data: unknown }).data).toMatchObject({
      name: "Delta Mills",
      code: "DM-1",
      tax_id: "123-456",
      address: "Cairo",
      lead_days: 3,
      payment_term_id: null,
      bank_details: "CIB 1234",
      notes: "Call first",
      client_ref: expect.any(String),
    });
  });

  it("on edit sends only the changed new fields, and null clears one", async () => {
    renderDialog({ ...(supplier as object), code: "DM-1", tax_id: "123", lead_days: 2, payment_term_id: "pt1" });
    fireEvent.change(screen.getByLabelText("Supplier code"), { target: { value: "DM-2" } });
    fireEvent.change(screen.getByLabelText("Tax registration number"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    const data = (writes()[0][0] as unknown as { data: Record<string, unknown> }).data;
    expect(data).toMatchObject({ code: "DM-2", tax_id: null });
    for (const k of ["address", "lead_days", "payment_term_id", "bank_details", "notes"]) expect(data).not.toHaveProperty(k);
  });
});
