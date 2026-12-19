import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Capability } from "@/generated/capabilities";

let held: Capability[] = [];
const mk = (id: string, code: string, type: string, subtype: string, name_en: string, name_ar: string, extra: Record<string, unknown> = {}) => ({
  id, code, type, subtype, name_en, name_ar, name: name_en, is_active: true, used: false, mapped_roles: [], balance: 0, ...extra,
});
const rows = [
  mk("4", "4110", "income", "sales", "Sales", "المبيعات", { used: true, balance: 250000 }),
  mk("1", "1110", "asset", "cash", "Cash in tills", "النقدية بالأدراج", { used: true, mapped_roles: ["till_cash"], balance: 120050 }),
  mk("2", "1120", "asset", "cash", "Cash in safe", "النقدية بالخزنة", { mapped_roles: ["safe_cash"] }),
  mk("3", "6910", "expense", "operating_expense", "General expenses", "مصروفات عامة"),
];
vi.mock("@/data/api/generated/api", () => ({
  useListAccounts: () => ({ data: rows, isLoading: false, isError: false }),
  updateAccount: vi.fn(),
  deleteAccount: vi.fn(),
  createAccount: vi.fn(),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => async () => true }));
vi.mock("@/components/app/page", () => ({
  Page: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PageHeader: ({ title, actions }: { title: React.ReactNode; actions?: React.ReactNode }) => <header><h1>{title}</h1>{actions}</header>,
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { AccountsPage, canDeleteAccount } = await import("./accounts-page");

const renderPage = () => render(<QueryClientProvider client={new QueryClient()}><AccountsPage /></QueryClientProvider>);

describe("Chart of accounts", () => {
  beforeEach(() => { held = ["accounting.read", "accounting.settings.edit"] as Capability[]; });

  it("groups accounts by type, in code order", () => {
    renderPage();
    const assets = within(screen.getByTestId("type-asset")).getAllByTestId("account-row");
    expect(assets.map((r) => within(r).getAllByRole("cell")[0].textContent)).toEqual(["1110", "1120"]);
    expect(screen.getByTestId("type-income")).toBeInTheDocument();
    expect(screen.getByTestId("type-expense")).toBeInTheDocument();
    expect(screen.queryByTestId("type-liability")).not.toBeInTheDocument();
  });

  it("offers Delete only for an account nothing used or mapped, and explains why for the rest", () => {
    renderPage();
    const [cash, safe] = within(screen.getByTestId("type-asset")).getAllByTestId("account-row");
    // Used and mapped: no Delete, the reason in words instead.
    expect(within(cash).queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(within(cash).getByRole("img", { name: /has entries/ })).toBeInTheDocument();
    // Mapped but unused: still no Delete.
    expect(within(safe).queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(within(safe).getByRole("img", { name: /account mapping/ })).toBeInTheDocument();
    // Free account: Delete is there.
    const free = within(screen.getByTestId("type-expense")).getByTestId("account-row");
    expect(within(free).getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("shows what an account is mapped to and no edit buttons without accounting.settings.edit", () => {
    held = ["accounting.read"] as Capability[];
    renderPage();
    expect(screen.getByText(/Mapped to: Cash in tills/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /New account/ })).not.toBeInTheDocument();
  });

  it("renders in Arabic: type words and account names follow the language", async () => {
    i18n.addResourceBundle("ar", "translation", { accounting: { accountTypes: { asset: "الأصول", income: "الإيرادات", expense: "المصروفات" } } }, true, true);
    await i18n.changeLanguage("ar");
    renderPage();
    expect(screen.getByRole("heading", { name: "الأصول" })).toBeInTheDocument();
    expect(screen.getByText("النقدية بالأدراج")).toBeInTheDocument();
    expect(screen.queryByText("Cash in tills")).not.toBeInTheDocument();
    await i18n.changeLanguage("en");
  });

  it("can delete only an unused, unmapped account", () => {
    expect(canDeleteAccount({ used: false, mapped_roles: [] })).toBe(true);
    expect(canDeleteAccount({ used: true, mapped_roles: [] })).toBe(false);
    expect(canDeleteAccount({ used: false, mapped_roles: ["ap"] })).toBe(false);
  });
});
