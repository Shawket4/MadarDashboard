import { createFileRoute } from "@tanstack/react-router";
import { ordersSearch } from "@/features/factory/search";
import { OrdersPage } from "@/features/factory/orders-page";

export const Route = createFileRoute("/_app/factory/orders")({
  validateSearch: ordersSearch.validateSearch,
  beforeLoad: ordersSearch.beforeLoad,
  component: OrdersPage,
});
