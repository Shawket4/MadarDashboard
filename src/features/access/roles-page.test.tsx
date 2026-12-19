import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmProvider } from "@/components/app/confirm-dialog";
import type { RoleView } from "@/data/api/generated/models";

const role: RoleView = {
  id: "r-1", key: "branch_manager", kind: "branch_manager", name_en: "Branch manager", name_ar: "مدير فرع",
  editable: true, is_system: true, members: 1, grants: [],
};

vi.mock("@/data/api/generated/api", () => ({
  deleteRole: vi.fn(),
  getListRolesQueryKey: () => ["roles"],
  getGetPolicyQueryKey: () => ["policy"],
  setPolicy: vi.fn(),
  setRoleGrant: vi.fn(),
  useListRoles: () => ({ data: [role], isLoading: false, isError: false }),
  useGetPolicy: () => ({ data: [], isLoading: false }),
}));
vi.mock("@/data/api/query", () => ({ queryClient: { invalidateQueries: vi.fn() } }));
vi.mock("@/data/scope/use-page-search", () => ({ usePageSearch: () => [{}, vi.fn()] }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  const authz = real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: true, platform: false, role_kinds: [], capabilities: ["staff.permissions.read", "staff.roles.manage"], ask_manager: [], limits: {} });
  return { ...real, useAuthz: () => authz, useCan: () => true };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { RolesPage } = await import("./roles-page");

describe("RolesPage", () => {
  it("renders the permission search boxes (list and ask-a-manager)", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ConfirmProvider>
          <RolesPage />
        </ConfirmProvider>
      </QueryClientProvider>,
    );
    const boxes = await screen.findAllByPlaceholderText("Search permissions");
    expect(boxes).toHaveLength(2);
  });
});
