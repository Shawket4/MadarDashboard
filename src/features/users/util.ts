import { queryClient } from "@/data/api/query";
import type { UserRole } from "@/data/api/generated/models";

export const invalidateUsers = () =>
  queryClient.invalidateQueries({
    predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/users"),
  });

/** How high a role stands. The till roles share the bottom rung. */
const RANK: Record<UserRole, number> = {
  super_admin: 4,
  org_admin: 3,
  branch_manager: 2,
  teller: 1,
  waiter: 1,
  kitchen: 1,
};

interface Person {
  id: string;
  role: UserRole;
}

/**
 * What the signed-in person may do to an account, by who they both are. It
 * mirrors the server's guards so the Users page never offers a click that ends
 * in a 403: nobody deletes themselves (their own row offers Edit only); Madar
 * and an owner manage everyone up to their own rank; anyone else manages only
 * people strictly below them (a branch manager: the till roles). The page adds
 * the capabilities (`staff.users.edit` / `staff.users.delete`) on top.
 */
export function accountReach(viewer: Person | null | undefined, target: Person): { edit: boolean; delete: boolean } {
  if (!viewer) return { edit: false, delete: false };
  if (viewer.id === target.id) return { edit: true, delete: false };
  const owner = viewer.role === "super_admin" || viewer.role === "org_admin";
  const may = owner ? RANK[target.role] <= RANK[viewer.role] : RANK[target.role] < RANK[viewer.role];
  return { edit: may, delete: may };
}
