import { useTranslation } from "react-i18next";

import { Combobox } from "@/components/app/combobox";
import { useListTimezones } from "@/data/api/generated/api";

/** The picker's value for "follow the business's zone" (a branch with no zone of its own). */
export const INHERIT_ZONE = "__inherit__";

interface Props {
  value: string | null;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Offer "follow the business's zone" first, under this label ([`INHERIT_ZONE`]). */
  inherit?: { label: string };
}

/**
 * Searchable, select-only timezone picker. Options come from GET /timezones —
 * the labels of the backend `timezone_name` enum — so the form can never submit
 * a value the backend/DB would reject (single source of truth across DB,
 * backend, and this control).
 */
export function TimezoneSelect({ value, onChange, disabled, inherit }: Props) {
  const { t } = useTranslation();
  const { data: zones } = useListTimezones();

  const list = zones ?? [];
  const options = list.map((z) => ({
    value: z,
    label: z,
    // Let "new york" match "America/New_York".
    keywords: z.replace(/[/_]/g, " "),
  }));
  // Defensive: keep an already-set value visible even if the list hasn't loaded.
  if (value && value !== INHERIT_ZONE && !list.includes(value)) {
    options.unshift({ value, label: value, keywords: value.replace(/[/_]/g, " ") });
  }

  if (inherit) options.unshift({ value: INHERIT_ZONE, label: inherit.label, keywords: inherit.label });

  return (
    <Combobox
      options={options}
      value={value}
      onChange={onChange}
      disabled={disabled}
      placeholder={t("common.selectTimezone", "Select timezone…")}
      searchPlaceholder={t("common.searchTimezone", "Search timezones…")}
    />
  );
}
