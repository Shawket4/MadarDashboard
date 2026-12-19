import { createFileRoute } from "@tanstack/react-router";
import { factoryReportsSearch } from "@/features/factory/search";
import { FactoryReportsPage } from "@/features/factory/reports-page";

export const Route = createFileRoute("/_app/factory/reports")({
  validateSearch: factoryReportsSearch.validateSearch,
  beforeLoad: factoryReportsSearch.beforeLoad,
  component: FactoryReportsPage,
});
