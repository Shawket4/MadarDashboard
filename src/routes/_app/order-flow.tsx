import { createFileRoute } from "@tanstack/react-router";
import { OrderFlowPage } from "@/features/order-flow/order-flow-page";

/** Orders in progress at the branch in scope (the order flow's live view). */
export const Route = createFileRoute("/_app/order-flow")({
  component: OrderFlowPage,
});
