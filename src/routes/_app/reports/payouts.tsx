import { createFileRoute } from "@tanstack/react-router";
import { payoutsReportSearch } from "@/features/reports/search";
import { PayoutsPage } from "@/features/reports/payouts/payouts-page";

export const Route = createFileRoute("/_app/reports/payouts")({
  validateSearch: payoutsReportSearch.validateSearch,
  beforeLoad: payoutsReportSearch.beforeLoad,
  component: PayoutsPage,
});
