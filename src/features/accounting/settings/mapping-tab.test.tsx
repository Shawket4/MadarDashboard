import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const put = vi.fn(async (..._a: unknown[]) => ({}));
const acc = (id: string, code: string, subtype: string, name: string, is_active = true) => ({ id, code, subtype, name_en: name, name_ar: name, is_active });
const accounts = [acc("cash", "1110", "cash", "Cash in tills"), acc("bank", "1130", "bank", "Bank"), acc("sales", "4110", "sales", "Sales"), acc("old", "1199", "cash", "Old cash", false)];
const mapping = {
  rows: [
    { role: "till_cash", ref: "", ref_label: "", account_id: null, default_account_id: "cash", allowed: ["cash"], required: false },
    { role: "tender", ref: "visa", ref_label: "Visa", account_id: null, default_account_id: null, allowed: ["cash", "bank", "clearing", "receivable"], required: true },
    { role: "payout", ref: "stock_purchase", ref_label: "x", account_id: null, default_account_id: "cash", allowed: [], required: false },
  ],
};
vi.mock("@/data/api/generated/api", () => ({
  useGetAccountMapping: () => ({ data: mapping, isLoading: false, isError: false }),
  useListAccounts: () => ({ data: accounts }),
  putAccountMapping: (...a: unknown[]) => put(...a),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { MappingTab } = await import("./mapping-tab");
const { accountsFor } = await import("./mapping-lib");

describe("Account mapping", () => {
  it("offers a row only the accounts of its allowed kinds (active ones, plus the one it holds)", () => {
    expect(accountsFor(accounts, ["cash"], null).map((a) => a.id)).toEqual(["cash"]);
    expect(accountsFor(accounts, ["cash", "bank"], null).map((a) => a.id)).toEqual(["cash", "bank"]);
    expect(accountsFor(accounts, ["cash"], "old").map((a) => a.id)).toEqual(["cash", "old"]);
    expect(accountsFor(accounts, [], null)).toHaveLength(3);
  });

  it("shows the default hint, the required marker and the payout type in words", () => {
    render(<QueryClientProvider client={new QueryClient()}><MappingTab canEdit focus={null} /></QueryClientProvider>);
    expect(screen.getAllByText("Default: 1110 · Cash in tills", { selector: "p" })).toHaveLength(2);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.getByText("Stock purchase")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("marks the focused row (from the not-posted list)", () => {
    render(<QueryClientProvider client={new QueryClient()}><MappingTab canEdit focus={{ role: "tender", ref: "visa" }} /></QueryClientProvider>);
    const rows = screen.getAllByTestId("mapping-row");
    expect(rows.filter((r) => r.dataset.focused).length).toBe(1);
    expect(rows.find((r) => r.dataset.focused)).toHaveTextContent("Visa");
  });
});
