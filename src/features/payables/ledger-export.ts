import { useTranslation } from "react-i18next";

import type { ExportFile } from "@/components/app/export-button";
import { getPayablesLedger } from "@/data/api/generated/api";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { exportFile, toastExportError } from "@/lib/excel";
import { businessDate } from "@/lib/format";
import { ledgerConfig } from "./exports";

/**
 * The accountant's ledger as a file of the Export panel: the server's rows,
 * written by the one export writer (Excel, PDF or CSV as the panel's format says).
 */
export function useLedgerExportFile(range: { from?: string; to?: string; supplierId?: string; branchId?: string | null }): ExportFile {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const logoUrl = useExportLogo();
  return {
    key: "ledger",
    label: t("payables.action.exportLedger", "Ledger export for the accountant"),
    onExport: async (pick) => {
      try {
        const rows = await getPayablesLedger(orgId, {
          from: range.from || `${businessDate().slice(0, 4)}-01-01`,
          to: range.to || businessDate(),
          ...(range.supplierId ? { supplier_id: range.supplierId } : {}),
          ...(range.branchId ? { branch_id: range.branchId } : {}),
        } as never);
        await exportFile(ledgerConfig(rows, t as never, logoUrl), pick);
      } catch (e) {
        toastExportError(e);
        throw e;
      }
    },
  };
}
