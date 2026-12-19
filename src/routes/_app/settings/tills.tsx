import { createFileRoute } from "@tanstack/react-router";
import { TillsPane } from "@/features/till-close/tills-pane";

export const Route = createFileRoute("/_app/settings/tills")({
  component: TillsPane,
});
