import { createFileRoute } from "@tanstack/react-router";
import { journalSearch } from "@/features/accounting/search";
import { JournalPage } from "@/features/accounting/journal/journal-page";

export const Route = createFileRoute("/_app/accounting/journal")({
  validateSearch: journalSearch.validateSearch,
  beforeLoad: journalSearch.beforeLoad,
  component: JournalPage,
});
