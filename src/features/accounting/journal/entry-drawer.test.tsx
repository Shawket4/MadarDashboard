import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConfirmProvider } from "@/components/app/confirm-dialog";
import type { Capability } from "@/generated/capabilities";

let held: Capability[] = [];
let entry: Record<string, unknown> = {};

vi.mock("@/data/api/generated/api", () => ({
  useGetJournalEntry: () => ({ data: entry, isLoading: false }),
  deleteJournalEntry: vi.fn(),
  postJournalEntry: vi.fn(),
  reverseJournalEntry: vi.fn(),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { EntryDrawer } = await import("./entry-drawer");

const line = (id: string, code: string, name: string, debit: number, credit: number) => ({
  id, position: 1, account_id: id, account_code: code, account_name: name, debit, credit, branch_name: null, supplier_name: null, label: null,
});
const manual = {
  id: "e1", org_id: "o", number: 12, ref: "JE-12", date: "2026-12-18", kind: "manual", status: "posted", source_type: "manual",
  memo: "Rent for December", total: 1_500_000, reversed_by_id: null, event_date: null,
  lines: [line("a", "5200", "Rent", 1_500_000, 0), line("b", "1010", "Cash in safe", 0, 1_500_000)],
};

const renderDrawer = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ConfirmProvider><EntryDrawer entryId="e1" onOpenChange={vi.fn()} onOpenEntry={vi.fn()} onEdit={vi.fn()} /></ConfirmProvider>
    </QueryClientProvider>,
  );

describe("journal entry drawer", () => {
  beforeEach(() => { held = []; entry = manual; });

  it("shows the lines and the totals the server sent", () => {
    renderDrawer();
    expect(screen.getAllByTestId("entry-line")).toHaveLength(2);
    expect(screen.getByText("Rent")).toBeInTheDocument();
    const totals = within(screen.getByTestId("entry-totals"));
    expect(totals.getAllByText("EGP 15,000.00")).toHaveLength(2);
  });

  it("reverses only for someone who may post", () => {
    renderDrawer();
    expect(screen.queryByRole("button", { name: "Reverse" })).toBeNull();
  });

  it("offers Reverse on a posted manual entry with the post capability", () => {
    held = ["accounting.entries.post" as Capability];
    renderDrawer();
    expect(screen.getByRole("button", { name: "Reverse" })).toBeInTheDocument();
  });

  it("offers no Reverse once the entry is reversed", () => {
    held = ["accounting.entries.post" as Capability];
    entry = { ...manual, status: "reversed", reversed_by_id: "e2", reversed_by_ref: "JE-13" };
    renderDrawer();
    expect(screen.queryByRole("button", { name: "Reverse" })).toBeNull();
    expect(screen.getByRole("button", { name: "JE-13" })).toBeInTheDocument();
  });

  it("gives a draft Edit, Delete and Post by capability", () => {
    held = ["accounting.entries.create" as Capability, "accounting.entries.post" as Capability];
    entry = { ...manual, status: "draft", ref: null, number: null };
    renderDrawer();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post" })).toBeInTheDocument();
  });

  it("says an automatic entry is from a document and offers no action", () => {
    held = ["accounting.entries.create" as Capability, "accounting.entries.post" as Capability];
    entry = { ...manual, kind: "original", source_type: "pos_day", source_ref: "POS-2026-12-17", event_date: "2026-12-10", date: "2026-12-18" };
    renderDrawer();
    expect(screen.getByTestId("from-document")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reverse" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.getByTestId("moved-past-lock")).toBeInTheDocument();
  });
});
