import { createFileRoute } from "@tanstack/react-router";
import { PurchasingSettingsPage } from "@/features/payables/settings/purchasing-settings-page";

export const Route = createFileRoute("/_app/settings/purchasing")({
  component: PurchasingSettingsPage,
});
