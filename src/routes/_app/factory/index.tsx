import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/factory/")({
  beforeLoad: () => {
    throw redirect({ to: "/factory/today" });
  },
});
