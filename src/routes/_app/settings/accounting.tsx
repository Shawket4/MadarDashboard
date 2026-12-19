import { createFileRoute } from "@tanstack/react-router";
import { AccountingSettingsPage } from "@/features/accounting/settings/accounting-settings-page";

export const Route = createFileRoute("/_app/settings/accounting")({
  component: AccountingSettingsPage,
});
