import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

let settings: Record<string, unknown> = { set_up: false, fiscal_year_start_month: 1, unposted_count: 0, entries_count: 0, template: "eg_fnb_v1", org_id: "org-1" };
vi.mock("@/data/api/generated/api", () => ({
  useGetAccountingSettings: () => ({ data: settings, isLoading: false, isError: false }),
  useGetAccountMapping: () => ({ data: { rows: [] }, isLoading: false, isError: false }),
  useListAccounts: () => ({ data: [] }),
  useListUnpostedDocuments: () => ({ data: [], isLoading: false, isError: false }),
  putAccountingSettings: vi.fn(),
  putAccountMapping: vi.fn(),
  runAccountingPoster: vi.fn(),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: ["accounting.settings.edit"], ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { AccountingSettingsPage } = await import("./accounting-settings-page");

const renderPage = () => render(<QueryClientProvider client={new QueryClient()}><AccountingSettingsPage /></QueryClientProvider>);

describe("Settings > Accounting", () => {
  it("shows 'not set up' and only the Start the books form until a start date is saved", () => {
    renderPage();
    expect(screen.getByText("The books are not set up yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start the books" })).toBeDisabled();
    expect(screen.queryByRole("tab", { name: /Account mapping/ })).not.toBeInTheDocument();
  });

  it("shows the three tabs once the books are set up", () => {
    settings = { ...settings, set_up: true, start_date: "2026-01-01", posted_through: "2026-12-18", unposted_count: 2 };
    renderPage();
    expect(screen.queryByText("The books are not set up yet.")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Books" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Account mapping" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Not posted/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post now" })).toBeInTheDocument();
  });
});
