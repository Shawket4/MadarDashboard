/**
 * W2WEB-F7: a manager who works several branches picks among them. The server already answers
 * `GET /branches` with only the caller's own branches (branch_scope), and "All branches" for them is
 * every branch they work at. Only someone with one branch (nothing to choose) sees no picker; an owner
 * or Madar always does (the organisation is a scope of its own).
 */
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const branch = (id: string, name: string) => ({ id, name, org_id: "o1", is_active: true, kind: "branch" });
let listed: unknown[] = [];
vi.mock("@/data/api/generated/api", () => ({ useListBranches: () => ({ data: listed, isLoading: false }) }));
vi.mock("@tanstack/react-router", async () => ({
  ...(await import("@/test/url-search-mock")).routerMock(),
  useLocation: () => ({ pathname: "/dashboard" }),
}));
vi.mock("./org-picker", () => ({ OrgPicker: () => null }));
let caps: string[] = [];
let owner = false;
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner, platform: false, role_kinds: [], capabilities: caps, ask_manager: [], limits: {} }),
  };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { useAuthStore } = await import("@/data/stores/auth.store");
const { ScopeBar } = await import("./scope-bar");

beforeEach(() => {
  owner = false;
  caps = ["branches.read"];
  useAuthStore.setState({ user: { id: "u", name: "Mona", role: "branch_manager", org_id: "o1" } as never });
});

describe("ScopeBar: who picks a branch (W2WEB-F7)", () => {
  it("a manager with several branches picks among their own", () => {
    listed = [branch("b1", "Maadi"), branch("b2", "Zamalek")];
    render(<ScopeBar />);
    expect(screen.getByRole("combobox")).toHaveTextContent("All branches");
  });

  it("a manager with one branch has nothing to choose", () => {
    listed = [branch("b1", "Maadi")];
    render(<ScopeBar />);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("an owner always picks, one branch or more", () => {
    owner = true;
    useAuthStore.setState({ user: { id: "u", name: "Owner", role: "org_admin", org_id: "o1" } as never });
    listed = [branch("b1", "Maadi")];
    render(<ScopeBar />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });
});
