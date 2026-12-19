import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const run = vi.fn(async (..._a: unknown[]) => ({ entries_posted: 1, unposted: 0 }));
const docs = [
  { source_type: "pos_day", source_id: "s1", source_ref: "Zamalek · 2026-12-19", branch_name: "Zamalek", business_date: "2026-12-19", reason_code: "ACC_MAPPING_MISSING", reason_vars: { role: "tender", ref: "visa" }, first_seen_at: "2026-12-20T01:00:00Z", last_checked_at: "2026-12-20T02:00:00Z", attempts: 3 },
  { source_type: "supplier_doc", source_id: "s2", source_ref: "BL-12", branch_name: null, business_date: null, reason_code: "ACC_RULE_FAILED", reason_vars: {}, first_seen_at: "2026-12-20T01:00:00Z", last_checked_at: "2026-12-20T02:00:00Z", attempts: 1 },
];
vi.mock("@/data/api/generated/api", () => ({
  useListUnpostedDocuments: () => ({ data: docs, isLoading: false, isError: false }),
  useGetAccountMapping: () => ({ data: { rows: [{ role: "tender", ref: "visa", ref_label: "Visa", account_id: null, allowed: [], required: true }] } }),
  runAccountingPoster: (...a: unknown[]) => run(...a),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
// The screen's base words come from the merged locale files; give the test the few it reads.
i18n.addResourceBundle("en", "translation", {
  accounting: { roles: { tender: "Payment method" }, sourceTypes: { pos_day: "Sales day", supplier_doc: "Supplier document" } },
  errors: { codes: { ACC_RULE_FAILED: "This document could not be posted." } },
}, true, true);
const { UnpostedTab } = await import("./unposted-tab");

const renderTab = (onOpenMapping = vi.fn()) =>
  render(<QueryClientProvider client={new QueryClient()}><UnpostedTab canEdit onOpenMapping={onOpenMapping} /></QueryClientProvider>);

describe("Not posted", () => {
  it("says which role and method is unmapped, in words, and links to the mapping row", async () => {
    const open = vi.fn();
    renderTab(open);
    expect(screen.getByText("No account is mapped for Payment method · Visa.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Open the mapping" }));
    expect(open).toHaveBeenCalledWith({ role: "tender", ref: "visa" });
  });

  it("reads any other reason from its coded sentence", () => {
    renderTab();
    expect(screen.getByText("This document could not be posted.")).toBeInTheDocument();
    expect(screen.getByText("Sales day")).toBeInTheDocument();
  });

  it("posts one document again by its id, and all with an empty request", async () => {
    run.mockClear();
    renderTab();
    await userEvent.click(screen.getAllByRole("button", { name: "Post again" })[1]);
    expect(run).toHaveBeenCalledWith("org-1", { source_ids: ["s2"] });
    await userEvent.click(screen.getByRole("button", { name: "Post all again" }));
    expect(run).toHaveBeenLastCalledWith("org-1", {});
  });
});
