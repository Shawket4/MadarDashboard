import { createFileRoute } from "@tanstack/react-router";
import { purchasingReportsSearch } from "@/features/payables/search";
import { PurchasingReportsPage } from "@/features/payables/reports/purchasing-reports-page";

export const Route = createFileRoute("/_app/reports/purchasing")({
  validateSearch: purchasingReportsSearch.validateSearch,
  beforeLoad: purchasingReportsSearch.beforeLoad,
  component: PurchasingReportsPage,
});
