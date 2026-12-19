import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Capability } from "@/generated/capabilities";

const line = (id: string, ref: string, supplier: string, residual: number, scheduled = 0) => ({
  installment_id: id, doc_id: ref, ref, supplier_id: supplier, supplier_name: supplier, branch_name: null, due_date: "2027-01-01", seq: 1, installments_of: 1, amount: residual, residual, scheduled,
});
const due = {
  today: "2026-12-17",
  groups: [
    { group: "overdue", from: null, to: null, cash_needed: 500_000, lines: [line("a", "BL-118", "Delta Mills", 500_000)] },
    { group: "this_week", from: null, to: null, cash_needed: 0, lines: [] },
    { group: "next_week", from: null, to: null, cash_needed: 2_700_000, lines: [line("b", "BL-124", "Delta Mills", 2_100_000), line("c", "BL-117", "Nile Drinks", 600_000)] },
    { group: "later", from: null, to: null, cash_needed: 750_000, lines: [line("d", "BL-121", "Nile Drinks", 750_000, 150_000)] },
  ],
};
vi.mock("@/data/api/generated/api", () => ({ useGetPayablesDue: () => ({ data: due, isLoading: false, isError: false }), scheduleSupplierPayments: vi.fn() }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: null }) }));
vi.mock("./parts", () => ({}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: ["purchasing.payments.create" as Capability], ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ScheduleTab } = await import("./schedule-tab");

describe("payment schedule", () => {
  it("adds up the cash the ticked lines still need (open minus already scheduled)", async () => {
    const qc = new QueryClient();
    render(<QueryClientProvider client={qc}><ScheduleTab /></QueryClientProvider>);
    expect(screen.getByTestId("selected-cash")).toHaveTextContent("EGP 0.00");
    await userEvent.click(screen.getByRole("checkbox", { name: "Delta Mills BL-124" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Nile Drinks BL-121" }));
    // 21,000.00 + (7,500.00 - 1,500.00)
    expect(screen.getByTestId("selected-cash")).toHaveTextContent("EGP 27,000.00");
    expect(screen.getByText("Nothing due")).toBeInTheDocument();
  });
});
