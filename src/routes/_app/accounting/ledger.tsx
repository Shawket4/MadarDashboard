import { createFileRoute } from "@tanstack/react-router";
import { ledgerSearch } from "@/features/accounting/search";
import { LedgerPage } from "@/features/accounting/ledger/ledger-page";

export const Route = createFileRoute("/_app/accounting/ledger")({
  validateSearch: ledgerSearch.validateSearch,
  beforeLoad: ledgerSearch.beforeLoad,
  component: LedgerPage,
});
