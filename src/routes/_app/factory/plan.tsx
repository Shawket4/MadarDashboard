import { createFileRoute } from "@tanstack/react-router";
import { PlanPage } from "@/features/factory/plan-page";

export const Route = createFileRoute("/_app/factory/plan")({
  component: PlanPage,
});
