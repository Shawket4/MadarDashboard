import { createFileRoute } from "@tanstack/react-router";
import { AccountsPage } from "@/features/accounting/accounts/accounts-page";

export const Route = createFileRoute("/_app/accounting/accounts")({
  component: AccountsPage,
});
