import { createFileRoute } from "@tanstack/react-router";
import { CombinedCategoriesPage } from "@/features/menu/combined/combined-categories-page";

/** Menu › Combined categories: the POS's selling shortcuts, org-wide with a per-branch override. */
export const Route = createFileRoute("/_app/menu/combined")({
  component: CombinedCategoriesPage,
});
