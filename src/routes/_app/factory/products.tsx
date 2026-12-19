import { createFileRoute } from "@tanstack/react-router";
import { productsSearch } from "@/features/factory/search";
import { ProductsPage } from "@/features/factory/products-page";

export const Route = createFileRoute("/_app/factory/products")({
  validateSearch: productsSearch.validateSearch,
  beforeLoad: productsSearch.beforeLoad,
  component: ProductsPage,
});
