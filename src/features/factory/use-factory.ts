import { useMemo } from "react";

import { useListProductionLocations } from "@/data/api/generated/api";
import type { ProductionLocation } from "@/data/api/generated/models";
import { useAuthzAt } from "@/data/authz/use-authz";
import { useOrgId } from "@/hooks/use-org-id";
import { useScope } from "@/data/scope/use-scope";
import { pickFactory } from "./queries";

export interface FactoryHere {
  orgId: string | null;
  /** Every warehouse of the org, producing or not. */
  locations: ProductionLocation[];
  /** The location the pages work at, or null when the business has no factory. */
  factory: ProductionLocation | null;
  /** Capability checks at the factory location. */
  at: ReturnType<typeof useAuthzAt>;
  isLoading: boolean;
  error: unknown;
  refetch: () => void;
}

/** The factory location of this person's scope, and what they may do there. */
export function useFactory(): FactoryHere {
  const orgId = useOrgId();
  const { branchId } = useScope();
  const q = useListProductionLocations(orgId ?? "", { query: { enabled: !!orgId } });
  const locations = useMemo(() => q.data ?? [], [q.data]);
  const factory = useMemo(() => pickFactory(locations, branchId), [locations, branchId]);
  const at = useAuthzAt(factory?.branch_id);
  return { orgId, locations, factory, at, isLoading: q.isLoading, error: q.error, refetch: () => void q.refetch() };
}
