import { createFileRoute } from "@tanstack/react-router";
import { statementsSearch } from "@/features/accounting/search";
import { StatementsPage } from "@/features/accounting/statements/statements-page";

export const Route = createFileRoute("/_app/accounting/statements")({
  validateSearch: statementsSearch.validateSearch,
  beforeLoad: statementsSearch.beforeLoad,
  component: StatementsPage,
});
