import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Capability } from "@/generated/capabilities";

let held: Capability[] = [];
const create = vi.fn(async (..._a: unknown[]) => ({}));
const update = vi.fn(async (..._a: unknown[]) => ({}));
const post = vi.fn(async (..._a: unknown[]) => ({}));

const accounts = [
  { id: "a-cash", code: "1110", name_en: "Cash in tills", name_ar: "النقدية بالأدراج", is_active: true, subtype: "cash", template_key: "till_cash" },
  { id: "a-eq", code: "3310", name_en: "Opening balance equity", name_ar: "حساب الأرصدة الافتتاحية", is_active: true, subtype: "opening_balance", template_key: "opening_balance" },
];
vi.mock("@/data/api/generated/api", () => ({
  useGetAccountingSettings: () => ({ data: { start_date: "2026-01-01", lock_date: "2026-01-31" } }),
  useListAccounts: () => ({ data: accounts }),
  useListBranches: () => ({ data: [{ id: "b1", name: "Zamalek" }] }),
  useListSuppliers: () => ({ data: [{ id: "s1", name: "Dairy Co", is_active: true }] }),
  createJournalEntry: (...a: unknown[]) => create(...a),
  updateJournalEntry: (...a: unknown[]) => update(...a),
  postJournalEntry: (...a: unknown[]) => post(...a),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
// The picker is a popover in the app; a plain select is enough to show what the dialog does with it.
vi.mock("@/components/app/combobox", () => ({
  Combobox: ({ options, value, onChange, "aria-label": label }: { options: { value: string; label: string }[]; value: string | null; onChange: (v: string) => void; "aria-label"?: string }) => (
    <select aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
      <option value="" />
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  ),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ManualEntryDialog } = await import("./manual-entry-dialog");

const line = (id: string, account_id: string, debit: number, credit: number) => ({ id, position: 0, account_id, account_code: "", account_name: "", debit, credit });
const draft = (lines: ReturnType<typeof line>[], date = "2026-02-10") =>
  ({ id: "e1", org_id: "org-1", date, kind: "manual", status: "draft", memo: "Rent", lines, total: 0, created_at: "2026-02-10T00:00:00Z" }) as never;

const renderDialog = (entry?: never) =>
  render(<QueryClientProvider client={new QueryClient()}><ManualEntryDialog open onOpenChange={() => {}} entry={entry} /></QueryClientProvider>);

describe("ManualEntryDialog", () => {
  beforeEach(() => {
    create.mockClear(); update.mockClear(); post.mockClear();
    held = ["accounting.entries.create", "accounting.entries.post"] as Capability[];
  });

  it("says by how much an entry is out of balance and will not post it", () => {
    renderDialog(draft([line("l1", "a-cash", 10000, 0), line("l2", "a-eq", 0, 4000)]));
    expect(screen.getByText(/Out of balance by/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save draft" })).toBeEnabled();
  });

  it("posts a balanced draft: saves its lines, then posts it", async () => {
    renderDialog(draft([line("l1", "a-cash", 10000, 0), line("l2", "a-eq", 0, 10000)]));
    expect(screen.queryByText(/Out of balance by/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Post" }));
    await waitFor(() => expect(post).toHaveBeenCalledWith("e1", {}));
    expect(update).toHaveBeenCalledWith("e1", expect.objectContaining({ date: "2026-02-10", lines: [expect.objectContaining({ account_id: "a-cash", debit: 10000 }), expect.objectContaining({ account_id: "a-eq", credit: 10000 })] }));
  });

  it("keeps Post disabled for someone without accounting.entries.post", () => {
    held = ["accounting.entries.create"] as Capability[];
    renderDialog(draft([line("l1", "a-cash", 10000, 0), line("l2", "a-eq", 0, 10000)]));
    expect(screen.getByRole("button", { name: "Post" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save draft" })).toBeEnabled();
  });

  it("warns when the date is on or before the lock date", () => {
    renderDialog(draft([line("l1", "a-cash", 100, 0), line("l2", "a-eq", 0, 100)], "2026-01-15"));
    expect(screen.getByText(/books are locked up to/)).toBeInTheDocument();
  });
});
