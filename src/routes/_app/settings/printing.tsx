import { createFileRoute } from "@tanstack/react-router";
import { PrintingPane } from "@/features/printing/printing-pane";

export const Route = createFileRoute("/_app/settings/printing")({
  component: PrintingPane,
});
