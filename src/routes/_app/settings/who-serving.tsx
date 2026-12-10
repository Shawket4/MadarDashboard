import { createFileRoute } from "@tanstack/react-router";
import { WhoServingPane } from "@/features/serve-pick/who-serving-pane";

export const Route = createFileRoute("/_app/settings/who-serving")({
  component: WhoServingPane,
});
