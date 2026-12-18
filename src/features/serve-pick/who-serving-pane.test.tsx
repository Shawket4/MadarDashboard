/**
 * Settings › Who's serving (owner, 2026-12-09): the business's rule, saved
 * by whoever holds org.settings.edit and read-only for anyone who may only
 * read the business's settings. Branches with a rule of their own are listed
 * under it, with the way to Branches; with none, the list is not there.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { Branch, Org } from "@/data/api/generated/models";

let held: string[] = [];
let org: Partial<Org> | undefined;
let branches: Partial<Branch>[] = [];
let orgFails = false;
const enabledSeen: boolean[] = [];

const updateOrg = vi.fn(async (_id: string, body: { serve_pick?: string }) => ({ ...org, ...body }));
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
vi.mock("@/components/app/link", () => ({
  Link: ({ children, to, className }: { children: ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>{children}</a>
  ),
}));
vi.mock("@/features/branches/util", () => ({ invalidateBranches: () => invalidateBranches() }));
vi.mock("@/data/api/generated/api", () => ({
  getGetOrgQueryKey: (id: string) => [`/orgs/${id}`],
  updateOrg: (id: string, body: { serve_pick?: string }) => updateOrg(id, body),
  useGetOrg: (_id: string, opts?: { query?: { enabled?: boolean } }) => {
    enabledSeen.push(opts?.query?.enabled ?? true);
    return {
      data: orgFails ? undefined : org,
      isLoading: false,
      isFetching: false,
      isError: orgFails,
      error: orgFails ? new Error("boom") : null,
      refetch: vi.fn(),
    };
  },
  useListBranches: () => ({ data: branches, isLoading: false, isError: false }),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { WhoServingPane } = await import("./who-serving-pane");

const renderPane = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WhoServingPane />
    </QueryClientProvider>,
  );

const radio = (name: RegExp) => screen.getByRole("radio", { name });

beforeEach(() => {
  held = ["org.settings.read", "org.settings.edit"];
  org = { id: "org-1", name: "Madar Coffee", serve_pick: "at_charge" };
  branches = [
    { id: "b1", name: "Zamalek", kind: "branch", serve_pick: null, serve_pick_effective: "at_charge" },
    { id: "b2", name: "Maadi", kind: "branch", serve_pick: "at_handover", serve_pick_effective: "at_handover" },
    { id: "b3", name: "Heliopolis", kind: "branch", serve_pick: "off", serve_pick_effective: "off" },
    { id: "w1", name: "Stores", kind: "warehouse", serve_pick: "off", serve_pick_effective: "off" },
  ];
  orgFails = false;
  enabledSeen.length = 0;
  updateOrg.mockClear();
  invalidateBranches.mockClear();
});

describe("Settings › Who's serving", () => {
  it("shows the business's rule, each choice with its line", () => {
    renderPane();
    expect(screen.getByRole("radiogroup", { name: "When the till asks" })).toBeInTheDocument();
    expect(radio(/^At Charge/)).toHaveAttribute("aria-checked", "true");
    expect(radio(/^Off/)).toHaveAttribute("aria-checked", "false");
    expect(radio(/^At handover/)).toHaveAttribute("aria-checked", "false");
    expect(radio(/^Off/)).toHaveTextContent("Each sale is credited to whoever is signed in on the till.");
    expect(radio(/^At Charge/)).toHaveTextContent("The till asks who's serving before it takes the payment.");
    expect(radio(/^At handover/)).toHaveTextContent(/Online orders are still asked at Charge, and branches with the order flow off ask at Charge\./);
  });

  it("an organisation from before the setting reads as Off", () => {
    org = { id: "org-1", name: "Madar Coffee" };
    renderPane();
    expect(radio(/^Off/)).toHaveAttribute("aria-checked", "true");
  });

  it("saves the chosen rule to the organisation and refreshes the branches that follow it", async () => {
    const user = userEvent.setup();
    renderPane();
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await user.click(radio(/^At handover/));
    expect(radio(/^At handover/)).toHaveAttribute("aria-checked", "true");
    await user.click(save);
    await waitFor(() => expect(updateOrg).toHaveBeenCalledWith("org-1", { serve_pick: "at_handover" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Who's serving saved"));
    expect(invalidateBranches).toHaveBeenCalled();
  });

  it("a refused save says why", async () => {
    updateOrg.mockRejectedValueOnce(Object.assign(new Error("nope"), { response: { status: 403, data: { error: "FORBIDDEN", message: "Not allowed" } } }));
    const user = userEvent.setup();
    renderPane();
    await user.click(radio(/^Off/));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("shows the channel prices switch under the rule, off, and a flip sends only that field", async () => {
    const user = userEvent.setup();
    renderPane();
    const sw = screen.getByRole("switch", { name: "Charge channel prices online" });
    expect(sw).not.toBeChecked();
    await user.click(sw);
    await waitFor(() => expect(updateOrg).toHaveBeenCalledWith("org-1", { charge_channel_prices: true }));
  });

  it("is read-only without org.settings.edit: it says so, the choices are disabled, and there is no Save", () => {
    held = ["org.settings.read"];
    renderPane();
    expect(screen.getByText("You can see this setting, but only an owner or admin can change it.")).toBeInTheDocument();
    for (const r of screen.getAllByRole("radio")) expect(r).toBeDisabled();
    expect(radio(/^At Charge/)).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("without org.settings.read it is a restricted page that asks the server nothing", () => {
    held = [];
    renderPane();
    expect(screen.getByText("Your account can't see this setting. The owner can give you access.")).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(enabledSeen.every((e) => e === false)).toBe(true);
  });

  it("lists the branches with their own rule (never a warehouse), and links to Branches", () => {
    renderPane();
    const list = screen.getByRole("region", { name: "Branches with their own rule" });
    const rows = list.querySelectorAll("li");
    expect([...rows].map((li) => li.textContent)).toEqual(["MaadiAt handover", "HeliopolisOff"]);
    expect(screen.getByRole("link", { name: "Change a branch's own rule in Branches." })).toHaveAttribute("href", "/branches");
  });

  it("with no branch of its own rule, there is no list", () => {
    branches = branches.map((b) => ({ ...b, serve_pick: b.kind === "warehouse" ? "off" : null }));
    renderPane();
    expect(screen.queryByRole("region", { name: "Branches with their own rule" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Branches/ })).toBeNull();
  });

  it("an organisation that fails to load says so", () => {
    orgFails = true;
    renderPane();
    expect(screen.getByText("Couldn't load this setting")).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("in formal Arabic, with the till's words", async () => {
    await i18n.changeLanguage("ar");
    try {
      renderPane();
      expect(screen.getByRole("radio", { name: /^عند التحصيل/ })).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("radio", { name: /^عند التسليم/ })).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: /^متوقف/ })).toBeInTheDocument();
    } finally {
      // Unmount first: a language switch under a mounted tree re-renders it outside act.
      cleanup();
      await i18n.changeLanguage("en");
    }
  });
});
