import { useTranslation } from "react-i18next";

import { SelectGroup, SelectItem, SelectLabel } from "@/components/ui/select";
import { groupByKind } from "./transfers-lib";

/** Select options grouped Factories, Warehouses, Branches. */
export function LocationSelectItems({ locations }: { locations: { id: string; name: string; kind?: string | null }[] }) {
  const { t } = useTranslation();
  const label = { factory: t("inventory.transfers.group.factories", "Factories"), warehouse: t("inventory.transfers.group.warehouses", "Warehouses"), branch: t("inventory.transfers.group.branches", "Branches") };
  return (
    <>
      {groupByKind(locations).map((g) => (
        <SelectGroup key={g.kind}>
          <SelectLabel>{label[g.kind]}</SelectLabel>
          {g.items.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
        </SelectGroup>
      ))}
    </>
  );
}
