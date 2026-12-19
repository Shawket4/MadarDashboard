import { useEffect, useMemo, useRef } from "react";
import { isSelling } from "@/lib/selling";
import { useTranslation } from "react-i18next";
import { useLocation } from "@tanstack/react-router";
import { Factory, SlidersHorizontal, Store, Warehouse } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DateRangePicker } from "@/components/app/date-range-picker";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useListBranches } from "@/data/api/generated/api";
import { useAppStore } from "@/data/stores/app.store";
import { useAuthStore } from "@/data/stores/auth.store";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useScope } from "@/data/scope/use-scope";
import { OrgPicker } from "./org-picker";
import { SCOPE_PRESETS, type ScopePreset } from "@/data/scope/presets";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";

const ALL_BRANCHES = "__all__";

const presetFallback: Record<ScopePreset, string> = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  mtd: "Month to date",
  custom: "Custom",
};

function ScopeControls({ className }: { className?: string }) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const selectedOrgId = useAppStore((s) => s.selectedOrgId);
  // Someone who works every branch picks one (one branch or twenty: the organisation is a scope of its
  // own). Anyone else picks among the branches they work at, when there are several: the server answers
  // `GET /branches` with only those, and their "All branches" is all of them (W2WEB-F7).
  const authz = useAuthz();
  const everyBranch = authz.platform || authz.owner;
  const canReadBranches = everyBranch || authz.can(Cap.branchesRead);
  const orgId = user?.role === "super_admin" ? selectedOrgId : (user?.org_id ?? null);

  const { branchId, preset, from, to, setBranch, setPreset, setCustomRange } = useScope();

  const { data: branches, isLoading: branchesLoading } = useListBranches(
    { org_id: orgId ?? "" },
    { query: { enabled: Boolean(canReadBranches && orgId) } },
  );
  // A warehouse only holds stock, so it is a scope on Inventory pages alone;
  // everywhere else (sales, menu, tills) the picker lists selling branches.
  const { pathname } = useLocation();
  const withWarehouses = pathname.startsWith("/inventory") || pathname.startsWith("/factory");
  const activeBranches = useMemo(
    () => (branches ?? []).filter((b) => b.is_active && (withWarehouses || isSelling(b))),
    [branches, withWarehouses],
  );
  const shops = activeBranches.filter(isSelling);
  const warehouses = activeBranches.filter((b) => b.kind === "warehouse");
  const factories = activeBranches.filter((b) => b.kind === "factory");
  const canPickBranch = everyBranch || activeBranches.length > 1;

  // Self-heal a stale/invalid scoped branch: a branchId persisted from a prior
  // session/org (login doesn't reset it) or one since deactivated isn't in this
  // org's list, yet every scoped query still fires against it and 403/404s — a
  // silent, data-less state that today only a logout clears. If the scoped
  // branch isn't a valid active branch here, fall back to "all branches".
  // A warehouse picked on Inventory is set aside, not forgotten, while other
  // pages list selling branches; back on Inventory it is the scope again
  // unless something else was picked meanwhile.
  const parkedWarehouse = useRef<string | null>(null);
  useEffect(() => {
    if (!canPickBranch || !orgId || branchesLoading || !branches) return;
    if (branchId && !activeBranches.some((b) => b.id === branchId)) {
      const warehouse = branches.some((b) => b.id === branchId && b.is_active && !isSelling(b));
      parkedWarehouse.current = warehouse ? branchId : null;
      setBranch(null);
    } else if (branchId) {
      parkedWarehouse.current = null;
    } else if (withWarehouses && parkedWarehouse.current) {
      const id = parkedWarehouse.current;
      parkedWarehouse.current = null;
      if (activeBranches.some((b) => b.id === id)) setBranch(id);
    }
  }, [canPickBranch, orgId, branchesLoading, branches, activeBranches, branchId, setBranch, withWarehouses]);

  const presetOptions = useMemo(
    () => SCOPE_PRESETS.map((p) => ({ value: p, label: t(`scope.preset.${p}`, presetFallback[p]) })),
    [t],
  );

  return (
    <div className={className}>
      {/* Which shop, then which branch of it. Super admins only — every other
          role's org is fixed by their token, and the control would be a
          one-item list they could not change. */}
      <OrgPicker />
      {canPickBranch && branchesLoading ? (
        <div
          className="flex h-8 w-auto min-w-32 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground"
          aria-busy="true"
        >
          <Spinner />
          <span>{t("common.loading", "Loading…")}</span>
        </div>
      ) : canPickBranch ? (
        // One branch or twenty, the control is the same. It used to pin a
        // single-branch shop to its only branch and show a static label — on
        // the reasoning that there was nothing to choose — which quietly took
        // away the one scope that means "the organisation". Loyalty settings
        // live on an ORG row that branches inherit, so a shop pinned to its
        // branch could only ever write an override, and the defaults its second
        // branch would inherit stayed empty and unreachable.
        <Select value={branchId ?? ALL_BRANCHES} onValueChange={(v) => setBranch(v === ALL_BRANCHES ? null : v)}>
          <SelectTrigger className="h-8 w-auto min-w-32 gap-2">
            <Store className="size-4 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_BRANCHES}>{t("scope.allBranches", "All branches")}</SelectItem>
            {shops.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
            {warehouses.length ? (
              <SelectGroup>
                <SelectLabel>{t("scope.warehouses", "Warehouses")}</SelectLabel>
                {warehouses.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    <Warehouse className="size-4 text-muted-foreground" />
                    {b.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : null}
            {factories.length ? (
              <SelectGroup>
                <SelectLabel>{t("scope.factories", "Factories")}</SelectLabel>
                {factories.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    <Factory className="size-4 text-muted-foreground" />
                    {b.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : null}
          </SelectContent>
        </Select>
      ) : null}

      <DateRangePicker
        preset={preset}
        from={from}
        to={to}
        presets={presetOptions}
        onSelectPreset={(key) => setPreset(key as ScopePreset)}
        onApplyCustom={(f, t2) => setCustomRange(f, t2)}
      />
    </div>
  );
}

/** Inline scope controls for the desktop header. */
export function ScopeBar() {
  return <ScopeControls className="flex items-center gap-2" />;
}

/** Compact popover with the same controls — for the mobile header. */
export function ScopeBarMobile({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon-sm" className={cn(className)} aria-label={t("common.filters", "Filters")}>
          <SlidersHorizontal className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60">
        <ScopeControls className="flex flex-col gap-2 [&_[data-slot=select-trigger]]:w-full [&_[role=combobox]]:w-full" />
      </PopoverContent>
    </Popover>
  );
}
