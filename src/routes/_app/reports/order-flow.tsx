import { createFileRoute } from "@tanstack/react-router";
import { OrderFlowSpeedReportPage } from "@/features/order-flow/speed-report-page";

/** The order flow's speed report: paid to handed over. */
export const Route = createFileRoute("/_app/reports/order-flow")({
  component: OrderFlowSpeedReportPage,
});
