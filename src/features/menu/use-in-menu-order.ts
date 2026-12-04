import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useListCategories } from "@/data/api/generated/api";
import { inItemOrder, type MenuOrderItem } from "@/features/public-ordering/menu-order";
import { useOrgId } from "@/hooks/use-org-id";

/**
 * A list of the org's menu items in the menu's order for this reader: by
 * category (the manager's order), then A to Z by the name they read
 * (madar-shared's rule, through the wasm). For a list that shows translated
 * names from an unpaged read; a paged list is ordered by the server, as an
 * English reader sees the menu.
 *
 * Until the categories arrive the items stay as the server listed them.
 */
export function useInMenuOrder<T extends MenuOrderItem>(items: readonly T[] | undefined, enabled = true): readonly T[] {
  const { i18n } = useTranslation();
  const orgId = useOrgId() ?? "";
  const categories = useListCategories(
    { org_id: orgId },
    { query: { enabled: enabled && !!orgId, staleTime: 5 * 60_000 } },
  ).data;
  return useMemo(
    () => (items && categories ? inItemOrder(items, categories, i18n.language) : (items ?? [])),
    [items, categories, i18n.language],
  );
}
