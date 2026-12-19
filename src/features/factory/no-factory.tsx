import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Factory, Warehouse } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { setBranchProduces } from "@/data/api/generated/api";
import type { ProductionLocation } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { invalidateFactory } from "./lib";

/**
 * Shown by every factory page while no warehouse produces: the warehouses with
 * the switch that makes one the factory (there is nowhere else to switch the
 * first one on).
 */
export function NoFactory({ locations }: { locations: ProductionLocation[] }) {
  const { t } = useTranslation();
  const { can } = useAuthz();
  const canEdit = can(Cap.productionBomsEdit);
  const [busy, setBusy] = useState<string | null>(null);

  const flip = async (loc: ProductionLocation, produces: boolean) => {
    setBusy(loc.branch_id);
    try {
      await setBranchProduces(loc.branch_id, { produces });
      await invalidateFactory();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <EmptyState icon={Factory} title={t("factory.location.noneTitle", "No factory yet")} description={t("factory.location.noneBody", "Pick the warehouse where products are made. It keeps its stock, counts and purchasing, and gains production orders.")} />
      {canEdit && locations.length ? (
        <ul className="mx-auto max-w-xl divide-y rounded-xl border bg-card">
          {locations.map((l) => (
            <li key={l.branch_id} className="flex items-center justify-between gap-3 p-3">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                <Warehouse className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{l.name}</span>
              </span>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                {t("factory.location.switch", "This warehouse is the factory")}
                <Switch
                  checked={l.produces}
                  disabled={busy === l.branch_id}
                  onCheckedChange={(v) => void flip(l, v)}
                  aria-label={`${l.name}: ${t("factory.location.switch", "This warehouse is the factory")}`}
                />
              </label>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
