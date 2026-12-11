/**
 * The tills page offers a till action only to someone the server lets do it:
 * "Open till" asks for `till.open` (`tills:create`), "Cash Movement" and "Close
 * till" for `till.operate` (`tills:update`). They were shown to everyone, so a
 * manager whose right was switched off typed the float and got a 403 (sweep
 * WEB-12).
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap, type Capability } from "@/generated/capabilities";

import { till } from "./fixtures.test-util";

let held: Capability[] = [];
let myOpen = false;
const mine = till({ id: "mine", status: "open", closed_at: null });

vi.mock("./api", async () => ({
  ...(await vi.importActual<typeof import("./api")>("./api")),
  useTillPreFill: () => ({ data: myOpen ? { has_open_till: true, open_till: mine, suggested_opening_cash: 0 } : { has_open_till: false, open_till: null, suggested_opening_cash: 0 } }),
  useOpenTills: () => ({ data: [], isLoading: false }),
  useOpenBillsNotice: () => ({ data: undefined, isLoading: false }),
  useListTills: () => ({ data: { data: [mine], total: 1, total_pages: 1 }, isLoading: false, isPlaceholderData: false, error: null, refetch: vi.fn() }),
  useForceCloseTill: () => ({ mutate: vi.fn() }),
  useDeleteTill: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/data/api/generated/api", () => ({ getListTillsQueryOptions: vi.fn(), listTills: vi.fn() }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () => real.authzFrom({ user_id: "u1", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: "b1", scopeBranchId: "b1", isAllBranches: false }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => ({}) }));
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => null }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
vi.mock("@/components/app/page", () => ({
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageHeader: ({ actions }: { actions?: ReactNode }) => <header>{actions}</header>,
}));
vi.mock("./open-till-dialog", () => ({ OpenTillDialog: () => null }));
vi.mock("./close-till-dialog", () => ({ CloseTillDialog: () => null }));
vi.mock("./cash-movement-dialog", () => ({ CashMovementDialog: () => null }));
vi.mock("./till-report-sheet", () => ({ TillReportSheet: () => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { TillsPage } = await import("./tills-page");

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TillsPage />
    </QueryClientProvider>,
  );

async function menuOf(): Promise<string[]> {
  const row = screen.getAllByText("Mona Adel")[0].closest("tr, li, [role=row]") as HTMLElement;
  await userEvent.click(within(row).getByRole("button", { name: "Actions" }));
  return (await screen.findAllByRole("menuitem")).map((m) => m.textContent ?? "");
}

beforeEach(() => {
  held = [];
  myOpen = false;
});

describe("TillsPage — Open till", () => {
  it("is offered with till.open", () => {
    held = [Cap.tillOpen];
    mount();
    expect(screen.getByRole("button", { name: "Open till" })).toBeInTheDocument();
  });

  it("is not offered without it", () => {
    mount();
    expect(screen.queryByRole("button", { name: "Open till" })).toBeNull();
  });
});

describe("TillsPage — my open till's Cash movement and Close", () => {
  it("are offered with till.operate", async () => {
    held = [Cap.tillOperate];
    myOpen = true;
    mount();
    const items = await menuOf();
    expect(items).toEqual(expect.arrayContaining(["Cash Movement", "Close till"]));
  });

  it("are not offered without it", async () => {
    myOpen = true;
    mount();
    const items = await menuOf();
    expect(items).not.toContain("Cash Movement");
    expect(items).not.toContain("Close till");
    expect(items).toContain("View report");
  });
});
