/**
 * Settings › Printing (owner, 2026-12-18): the business's rule for when a
 * till prints kitchen chits. Saved by whoever holds org.settings.edit,
 * read-only for anyone who may only read the business's settings.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";

let held: string[] = [];
let org: Record<string, unknown> | undefined;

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
vi.mock("@/data/api/generated/api", () => ({
  getGetOrgQueryKey: (id: string) => [`/orgs/${id}`],
  updateOrg: (id: string, body: Record<string, unknown>) => updateOrg(id, body),
  useGetOrg: () => ({ data: org, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() }),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { PrintingPane } = await import("./printing-pane");

const renderPane = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PrintingPane />
    </QueryClientProvider>,
  );

const radio = (name: RegExp) => screen.getByRole("radio", { name });

beforeEach(() => {
  held = ["org.settings.read", "org.settings.edit"];
  org = { id: "org-1", name: "Madar Coffee", kitchen_chit_print: "auto_after_receipt" };
  updateOrg.mockClear();
  invalidateBranches.mockClear();
});

describe("Settings › Printing", () => {
  it("shows both choices with the business's rule picked", () => {
    renderPane();
    expect(radio(/^Automatically after the receipt/)).toHaveAttribute("aria-checked", "true");
    expect(radio(/^Only when the Kitchen button is tapped/)).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText(/A branch can set its own rule in its branch builder/)).toBeInTheDocument();
  });

  it("an organisation from before the setting reads as automatic", () => {
    org = { id: "org-1", name: "Madar Coffee" };
    renderPane();
    expect(radio(/^Automatically after the receipt/)).toHaveAttribute("aria-checked", "true");
  });

  it("saves the chosen rule as kitchen_chit_print", async () => {
    const user = userEvent.setup();
    renderPane();
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await user.click(radio(/^Only when the Kitchen button is tapped/));
    await user.click(save);
    await waitFor(() => expect(updateOrg).toHaveBeenCalledWith("org-1", { kitchen_chit_print: "on_tap" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Saved"));
    expect(invalidateBranches).toHaveBeenCalled();
  });

  it("a refused save says why", async () => {
    updateOrg.mockRejectedValueOnce(Object.assign(new Error("nope"), { response: { status: 403, data: { error: "FORBIDDEN", message: "Not allowed" } } }));
    const user = userEvent.setup();
    renderPane();
    await user.click(radio(/^Only when the Kitchen button is tapped/));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("is read-only without org.settings.edit: it says so, the choices are disabled, and there is no Save", () => {
    held = ["org.settings.read"];
    renderPane();
    expect(screen.getByText("Only the owner can change this.")).toBeInTheDocument();
    for (const r of screen.getAllByRole("radio")) expect(r).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });
});
