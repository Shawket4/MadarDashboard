import { useMemo } from "react";

import { useListBranches, useListCatalog, useListCategories, useListIngredientCategories, useListMenuItems } from "@/data/api/generated/api";
import type { Branch, Category, IngredientCategory, MenuItem, OrgIngredient } from "@/data/api/generated/models";
import { useHasFeature } from "@/hooks/use-plan";

/** What the steps read besides the document: ingredients, drinks, branches. */
export interface Lookups {
  /** The shop counts stock (paid plan): the stock step exists. */
  stock: boolean;
  ingredients: OrgIngredient[];
  ingredientsById: Map<string, OrgIngredient>;
  ingredientCategories: IngredientCategory[];
  items: MenuItem[];
  menuCategories: Category[];
  branches: Branch[];
}

const NONE: never[] = [];

export function useLookups(orgId: string | null, open: boolean): Lookups {
  const stock = useHasFeature("inventory");
  const on = open && !!orgId;
  const catalogQ = useListCatalog(orgId ?? "", undefined, { query: { enabled: on && stock } });
  const catsQ = useListIngredientCategories(orgId ?? "", { query: { enabled: on && stock } });
  const itemsQ = useListMenuItems({ org_id: orgId ?? "" }, { query: { enabled: on } });
  const menuCatsQ = useListCategories({ org_id: orgId ?? "" }, { query: { enabled: on } });
  const branchesQ = useListBranches({ org_id: orgId ?? "" }, { query: { enabled: on } });
  const ingredients = catalogQ.data ?? NONE;
  const ingredientsById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);
  return {
    stock,
    ingredients,
    ingredientsById,
    ingredientCategories: catsQ.data ?? NONE,
    items: itemsQ.data ?? NONE,
    menuCategories: menuCatsQ.data ?? NONE,
    branches: branchesQ.data ?? NONE,
  };
}
