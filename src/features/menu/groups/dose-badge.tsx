import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";

import { doseRange, type DoseRule } from "./dose";

/**
 * The quiet mark on a dose group wherever groups are listed: "Dose 0–20 g".
 * With `details` (the groups list), also "Optional" and how many named stops
 * the organisation gave its dial.
 */
export function DoseBadge({ rule, details = false }: { rule: DoseRule; details?: boolean }) {
  const { t } = useTranslation();
  const stops = rule.stops?.length ?? 0;
  return (
    <>
      <Badge variant="outline" className="font-normal tabular">
        {t("menu.dose.badge", { range: doseRange(rule), defaultValue: "Dose {{range}}" })}
      </Badge>
      {details && rule.optional ? (
        <Badge variant="outline" className="font-normal">
          {t("menu.dose.optional", "Optional")}
        </Badge>
      ) : null}
      {details && stops > 0 ? (
        <Badge variant="outline" className="font-normal tabular">
          {t("menu.dose.stopsBadge", { count: stops, defaultValue_one: "{{count}} named stop", defaultValue_other: "{{count}} named stops" })}
        </Badge>
      ) : null}
    </>
  );
}
