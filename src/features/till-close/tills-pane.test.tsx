/**
 * Settings › Tills (Release D, A1): the business's rule for what a till shows
 * after closing, plus the read-only table of who ends up with what. Saved by
 * whoever holds org.settings.edit, read-only for anyone who may only read.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";

let held: string[] = [];
let org: Record<string, unknown> | undefined;
let branches: Record<string, unknown>[] = [];
let users: Record<string, unknown>[] = [];

const updateOrg = vi.fn(async (_id: string, body: Record<string, unknown>) => ({ ...org, ...body }));
const invalidateBranches = vi.fn();

vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      real.authzFrom({
        user_id: "u",
        epoch: 0,
        spec_version: 0,
        owner: false,
        platform: false,
        role_kinds: [],
        capabilities: held as never,
        ask_manager: [],
        limits: {},
      }),
  };
});
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/features/branches/util", () => ({ invalidateBranches: () => invalidateBranches() }));
const q = (data: unknown) => ({ data, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() });
vi.mock("@/data/api/generated/api", () => ({
  getGetOrgQueryKey: (id: string) => [`/orgs/${id}`],
  updateOrg: (id: string, body: Record<string, unknown>) => updateOrg(id, body),
  useGetOrg: () => q(org),
  useListBranches: () => q(branches),
  useListUsers: () => q(users),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { TillsPane } = await import("./tills-pane");

const renderPane = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TillsPane />
    </QueryClientProvider>,
  );

const radio = (name: RegExp) => screen.getByRole("radio", { name });
const table = () => screen.getByTestId("till-close-summary");

beforeEach(() => {
  held = ["org.settings.read", "org.settings.edit"];
  org = { id: "org-1", name: "Madar Coffee", till_close_report: "show" };
  branches = [
    { id: "b1", name: "Branch A – Zamalek", kind: "branch", till_close_report: "hide", till_close_report_effective: "hide" },
    { id: "b2", name: "Branch B – Heliopolis", kind: "branch", till_close_report: null, till_close_report_effective: "show" },
    { id: "w1", name: "Central warehouse", kind: "warehouse", till_close_report: null, till_close_report_effective: "show" },
    { id: "f1", name: "Nitcha factory", kind: "factory", till_close_report: null, till_close_report_effective: "show" },
  ];
  users = [
    { id: "u1", name: "Hala Samir", branch_id: "b1", till_close_report: "show" },
    { id: "u2", name: "Sara Nabil", branch_id: "b1", till_close_report: null },
  ];
  updateOrg.mockClear();
  invalidateBranches.mockClear();
});

describe("Settings › Tills", () => {
  it("shows the business's rule picked and the version note", () => {
    renderPane();
    expect(radio(/^Show$/)).toHaveAttribute("aria-checked", "true");
    expect(radio(/^Hide$/)).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText(/Hide needs POS 0\.28 or later/)).toBeInTheDocument();
  });

  it("saves hide as till_close_report, and only that", async () => {
    const user = userEvent.setup();
    renderPane();
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await user.click(radio(/^Hide$/));
    await user.click(save);
    await waitFor(() => expect(updateOrg).toHaveBeenCalledWith("org-1", { till_close_report: "hide" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Saved."));
    expect(invalidateBranches).toHaveBeenCalled();
  });

  it("is read-only without org.settings.edit: it says so, the choices are disabled, and there is no Save", () => {
    held = ["org.settings.read"];
    renderPane();
    expect(screen.getByText("Only the owner can change this.")).toBeInTheDocument();
    for (const r of screen.getAllByRole("radio")) expect(r).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("the table lists the business, each branch (own or following) and only the people with their own setting", () => {
    renderPane();
    const t = within(table());
    expect(t.getByText(/^Business · applies where nothing is set below/)).toBeInTheDocument();
    const a = t.getByText("Branch A – Zamalek").closest("tr") as HTMLElement;
    expect(within(a).getByText("Hide")).toBeInTheDocument();
    expect(within(a).getByText("Till closed, own count only")).toBeInTheDocument();
    const b = t.getByText("Branch B – Heliopolis").closest("tr") as HTMLElement;
    expect(within(b).getByText("Follow the business: show")).toBeInTheDocument();
    expect(within(b).getByText("The report and the Print button")).toBeInTheDocument();
    expect(t.queryByText("Central warehouse")).toBeNull();
    expect(t.queryByText("Nitcha factory")).toBeNull();
    expect(t.getByText("Hala Samir · Branch A – Zamalek")).toBeInTheDocument();
    expect(t.queryByText(/Sara Nabil/)).toBeNull();
  });

  it("the following rows move with the choice before it is saved", async () => {
    const user = userEvent.setup();
    renderPane();
    await user.click(radio(/^Hide$/));
    const b = within(table()).getByText("Branch B – Heliopolis").closest("tr") as HTMLElement;
    expect(within(b).getByText("Follow the business: hide")).toBeInTheDocument();
    expect(within(b).getByText("Till closed, own count only")).toBeInTheDocument();
  });

  it("says so when no one has their own setting", () => {
    users = [{ id: "u2", name: "Sara Nabil", branch_id: "b1", till_close_report: null }];
    renderPane();
    expect(screen.getByText(/No one has their own setting/)).toBeInTheDocument();
  });
});
