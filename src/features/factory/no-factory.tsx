import { useTranslation } from "react-i18next";
import { Factory } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { Link } from "@/components/app/link";
import { buttonVariants } from "@/components/ui/button";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { keepScope } from "@/data/scope/list-search";
import { cn } from "@/lib/utils";

/**
 * Shown by every factory page while the business has no factory location: a
 * factory is its own kind of location, added on the Branches page.
 */
export function NoFactory() {
  const { t } = useTranslation();
  const { can } = useAuthz();
  return (
    <EmptyState
      icon={Factory}
      title={t("factory.location.noneTitle", "No factory yet")}
      description={t("factory.location.noneBody", "Add a location of kind Factory in Branches. It keeps its stock, counts and purchasing, and gains production orders.")}
      action={can(Cap.branchesRead) ? (
        <Link to="/branches" search={keepScope} className={cn(buttonVariants({ variant: "outline" }))}>
          {t("nav.branches", "Branches")}
        </Link>
      ) : undefined}
    />
  );
}
