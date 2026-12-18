/**
 * The Users page offered Delete on the viewer's own row and an edit pencil
 * (and a row click into the edit dialog) on people the server refuses to let
 * them touch, so a normal click ended in a 403 (account changes walk,
 * 2026-12-09). Edit and Delete now follow `accountReach` plus the
 * capabilities, and a row opens the dialog only when its Edit is offered.
 */
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap, type Capability } from "@/generated/capabilities";
import type { UserPublic } from "@/data/api/generated/models";

const people: UserPublic[] = [
  { id: "o1", name: "Owner One", role: "org_admin", is_active: true, org_id: "org-1" },
  { id: "o2", name: "Owner Two", role: "org_admin", is_active: true, org_id: "org-1" },
  { id: "m1", name: "Manager One", role: "branch_manager", is_active: true, org_id: "org-1" },
  { id: "m2", name: "Manager Two", role: "branch_manager", is_active: true, org_id: "org-1" },
  { id: "t1", name: "Teller One", role: "teller", is_active: true, org_id: "org-1" },
] as UserPublic[];

let me: UserPublic | null = null;
let caps = new Set<Capability>();
let search: Record<string, string | undefined> = {};
type TableProps = {
  data: UserPublic[];
  rowActions: (u: UserPublic) => ReactNode;
  onRowClick?: (u: UserPublic) => void;
  isRowClickable?: (u: UserPublic) => boolean;
};
let table: TableProps | null = null;

vi.mock("@/data/api/generated/api", () => ({
  deleteUser: vi.fn(),
  useListUsers: () => ({ data: people, isLoading: false, error: null, refetch: vi.fn() }),
  useLinkableUsers: () => ({ data: [] }),
}));
vi.mock("@/data/authz/use-authz", () => ({ useAuthz: () => ({ can: (c: Capability) => caps.has(c) }) }));
vi.mock("@/data/stores/auth.store", () => ({
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ user: me }),
}));
vi.mock("@/data/scope/use-page-search", () => ({ usePageSearch: () => [search, vi.fn()] }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/hooks/use-org-modules", () => ({ useOrgModules: () => [] }));
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => null }));
vi.mock("@/lib/excel", () => ({ exportFile: vi.fn(), toastExportError: vi.fn() }));
vi.mock("@/components/app/data-table", () => ({
  DataTable: (p: TableProps) => {
    table = p;
    return (
      <div>
        {p.data.map((u) => (
          <div key={u.id} data-testid={`row-${u.id}`}>
            {p.rowActions(u)}
          </div>
        ))}
      </div>
    );
  },
}));
vi.mock("./row-action", () => ({
  // `destructive` styles the real RowAction's glyph; it must not reach the DOM here.
  RowAction: ({ label, children: _c, destructive: _d, ...rest }: { label: string; children: ReactNode; destructive?: boolean }) => (
    <button type="button" aria-label={label} {...rest} />
  ),
}));
vi.mock("./user-dialog", () => ({ UserDialog: ({ user }: { user: UserPublic | null }) => <div>dialog for {user?.id ?? "new"}</div> }));
vi.mock("./branch-assign-dialog", () => ({ BranchAssignDialog: () => null }));
vi.mock("@/features/access/person-access-sheet", () => ({ PersonAccessSheet: () => null }));
vi.mock("@/features/dawam/add-employees", () => ({ AddEmployeeDialog: () => null }));
vi.mock("@/components/app/page", () => ({
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageHeader: () => null,
}));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
vi.mock("@/components/app/export-button", () => ({ ExportButton: () => null }));
vi.mock("@/components/app/stat-card", () => ({ StatCard: () => null }));

await import("@/i18n");
const { UsersPage } = await import("./users-page");

const actionsOn = (id: string) =>
  within(screen.getByTestId(`row-${id}`))
    .queryAllByRole("button")
    .map((b) => b.getAttribute("aria-label"))
    .filter((l) => l === "Edit" || l === "Delete");
const clickable = (id: string) => {
  const u = people.find((p) => p.id === id)!;
  return !!table?.onRowClick && (table.isRowClickable?.(u) ?? true);
};
const person = (id: string) => people.find((p) => p.id === id)!;

beforeEach(() => {
  caps = new Set([Cap.staffUsersEdit, Cap.staffUsersDelete]);
  search = {};
  table = null;
});

describe("Users page: Edit and Delete only where the server allows them", () => {
  it("a branch manager edits themselves (no Delete) and manages tellers, never owners or other managers", () => {
    me = person("m1");
    render(<UsersPage />);
    expect(actionsOn("m1")).toEqual(["Edit"]);
    expect(actionsOn("t1")).toEqual(["Edit", "Delete"]);
    for (const id of ["o1", "o2", "m2"]) expect(actionsOn(id), id).toEqual([]);
    expect(clickable("m1")).toBe(true);
    expect(clickable("t1")).toBe(true);
    for (const id of ["o1", "o2", "m2"]) expect(clickable(id), id).toBe(false);
  });

  it("an owner manages everyone, other owners included, but is never offered Delete on their own row", () => {
    me = person("o1");
    render(<UsersPage />);
    expect(actionsOn("o1")).toEqual(["Edit"]);
    for (const id of ["o2", "m1", "m2", "t1"]) expect(actionsOn(id), id).toEqual(["Edit", "Delete"]);
    for (const id of people.map((p) => p.id)) expect(clickable(id), id).toBe(true);
  });

  it("without staff.users.edit there is no Edit and no row opens the dialog, your own included", () => {
    me = person("o1");
    caps = new Set([Cap.staffUsersDelete]);
    render(<UsersPage />);
    expect(actionsOn("o1")).toEqual([]);
    expect(actionsOn("o2")).toEqual(["Delete"]);
    for (const id of people.map((p) => p.id)) expect(clickable(id), id).toBe(false);
  });

  it("a link to someone the viewer may not edit opens no dialog", () => {
    me = person("m1");
    search = { edit: "o1" };
    const { unmount } = render(<UsersPage />);
    expect(screen.queryByText(/dialog for/)).toBeNull();
    unmount();
    search = { edit: "t1" };
    render(<UsersPage />);
    expect(screen.getByText("dialog for t1")).toBeInTheDocument();
  });
});

/**
 * "Assign branches" changes someone's access: the server asks for
 * `staff.users.edit`, then `staff.permissions.edit` and dominance (never your own
 * account, only someone below you). It was offered to every manager on every
 * staff row by the target's role alone, so a default branch manager's click
 * ended in "missing authority" (sweep WEB-10).
 */
describe("Users page: Assign branches only where the server allows it", () => {
  const assignOn = (id: string) =>
    within(screen.getByTestId(`row-${id}`))
      .queryAllByRole("button")
      .some((b) => b.getAttribute("aria-label") === "Assign branches");

  it("a default branch manager (no staff.permissions.edit) is offered it on nobody", () => {
    me = person("m1");
    render(<UsersPage />);
    for (const p of people) expect(assignOn(p.id), p.id).toBe(false);
  });

  it("with staff.permissions.edit: on people below them, never on themselves", () => {
    me = person("m1");
    caps = new Set([Cap.staffUsersEdit, Cap.staffPermissionsEdit]);
    render(<UsersPage />);
    expect(assignOn("t1")).toBe(true);
    for (const id of ["m1", "m2", "o1", "o2"]) expect(assignOn(id), id).toBe(false);
  });

  it("an owner: on the managers and till roles, not on their own row", () => {
    me = person("o1");
    caps = new Set([Cap.staffUsersEdit, Cap.staffPermissionsEdit]);
    render(<UsersPage />);
    expect(assignOn("m1")).toBe(true);
    expect(assignOn("t1")).toBe(true);
    expect(assignOn("o1")).toBe(false);
  });
});
