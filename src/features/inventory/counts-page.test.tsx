/**
 * Starting a count asks for `inventory.counts.create` (stocktakes:create).
 * Someone who may only read counts saw "Start a count" and "Count this branch"
 * and got a 403 (sweep WEB-21).
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap, type Capability } from "@/generated/capabilities";

let held: Capability[] = [];

vi.mock("@tanstack/react-router", async () => (await import("@/test/url-search-mock")).routerMock({ Link: (p: { children: ReactNode }) => <a>{p.children}</a> }));
vi.mock("@/data/api/generated/api", () => ({
  createStocktake: vi.fn(),
  getVarianceReportQueryOptions: () => ({ queryKey: ["v"], queryFn: vi.fn() }),
  useListCatalog: () => ({ data: [] }),
  useListIngredientCategories: () => ({ data: [] }),
  // Never counted: the first-run card shows.
  useListStocktakes: () => ({ data: [], isLoading: false, error: null, refetch: vi.fn() }),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => null }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: "b-1", scopeBranchId: "b-1", isAllBranches: false }) }));
vi.mock("@/components/app/page", () => ({
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageHeader: ({ actions }: { actions?: ReactNode }) => <header>{actions}</header>,
}));
vi.mock("./count-editor", () => ({ CountEditor: () => null }));
vi.mock("./variance-report-dialog", () => ({ VarianceReportDialog: () => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CountsPage } = await import("./counts-page");

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CountsPage />
    </QueryClientProvider>,
  );

beforeEach(() => {
  held = [];
});

describe("CountsPage — starting a count", () => {
  it("read-only: no Start a count, no Count this branch", () => {
    held = [Cap.inventoryCountsRead];
    mount();
    expect(screen.queryByRole("button", { name: "Start a count" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Count this branch" })).toBeNull();
  });

  it("with inventory.counts.create: both", () => {
    held = [Cap.inventoryCountsRead, Cap.inventoryCountsCreate];
    mount();
    expect(screen.getByRole("button", { name: "Start a count" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Count this branch" })).toBeInTheDocument();
  });
});
