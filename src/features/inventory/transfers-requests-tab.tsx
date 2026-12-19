import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeftRight } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import type { StockTransfer } from "@/data/api/generated/models";
import { preparingColumns, requestsColumns } from "./transfers-columns";
import { groupRequests } from "./transfers-lib";

interface Common {
  rows: StockTransfer[];
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  onOpen: (tr: StockTransfer) => void;
}

/** Requests: rows waiting for you, then rows waiting for the other side. */
export function TransfersRequestsTab({ rows, loading, error, onRetry, onOpen, myBranchIds }: Common & { myBranchIds: Set<string> }) {
  const { t } = useTranslation();
  const columns = useMemo(() => requestsColumns(t, myBranchIds), [t, myBranchIds]);
  const { waiting, other } = useMemo(() => groupRequests(rows, myBranchIds), [rows, myBranchIds]);
  if (!loading && !error && rows.length === 0) {
    return (
      <EmptyState
        icon={ArrowLeftRight}
        title={t("inventory.transfers.noRequests", "No requests waiting")}
        description={t("inventory.transfers.noRequestsHint", "Requests and offers that need an answer show up here.")}
      />
    );
  }
  const table = (data: StockTransfer[]) => (
    <DataTable columns={columns} data={data} loading={loading} error={error} onRetry={onRetry} getRowId={(tr) => tr.id} onRowClick={onOpen} hideViewOptions />
  );
  return (
    <div className="space-y-6">
      <section className="space-y-2" aria-label={t("inventory.transfers.waitingForYou", "Waiting for you")}>
        <h2 className="text-sm font-medium">{t("inventory.transfers.waitingForYou", "Waiting for you")} <span className="text-muted-foreground">({waiting.length})</span></h2>
        {table(waiting)}
      </section>
      <section className="space-y-2" aria-label={t("inventory.transfers.waitingForOther", "Waiting for the other side")}>
        <h2 className="text-sm font-medium">{t("inventory.transfers.waitingForOther", "Waiting for the other side")} <span className="text-muted-foreground">({other.length})</span></h2>
        {table(other)}
      </section>
    </div>
  );
}

/** Being prepared: accepted (or draft) transfers the sender is packing. */
export function TransfersPreparingTab({ rows, loading, error, onRetry, onOpen }: Common) {
  const { t } = useTranslation();
  const columns = useMemo(() => preparingColumns(t), [t]);
  return (
    <DataTable
      columns={columns} data={rows} loading={loading} error={error} onRetry={onRetry} getRowId={(tr) => tr.id} onRowClick={onOpen}
      emptyState={<EmptyState icon={ArrowLeftRight} title={t("inventory.transfers.noTransfers", "No transfers found")} />}
    />
  );
}
