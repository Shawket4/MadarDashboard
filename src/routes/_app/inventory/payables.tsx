import { createFileRoute } from "@tanstack/react-router";
import { payablesSearch } from "@/features/payables/search";
import { PayablesPage } from "@/features/payables/payables-page";

export const Route = createFileRoute("/_app/inventory/payables")({
  validateSearch: payablesSearch.validateSearch,
  beforeLoad: payablesSearch.beforeLoad,
  component: PayablesPage,
});
