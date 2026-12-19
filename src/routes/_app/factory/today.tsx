import { createFileRoute } from "@tanstack/react-router";
import { TodayPage } from "@/features/factory/today-page";

export const Route = createFileRoute("/_app/factory/today")({
  component: TodayPage,
});
