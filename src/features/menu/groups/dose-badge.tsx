import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";

import { doseRange, type DoseRule } from "./dose";

/** The quiet mark on a dose group wherever groups are listed: "Dose 0–20 g". */
export function DoseBadge({ rule }: { rule: DoseRule }) {
  const { t } = useTranslation();
  return (
    <Badge variant="outline" className="font-normal tabular">
      {t("menu.dose.badge", { range: doseRange(rule), defaultValue: "Dose {{range}}" })}
    </Badge>
  );
}
