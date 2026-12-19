import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";

/** The search field shared by every permission list: clear button, Esc clears. */
export function PermissionSearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();
  const placeholder = t("access.searchPlaceholder", "Search permissions");
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            e.stopPropagation();
            onChange("");
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="ps-9 pe-9 [&::-webkit-search-cancel-button]:hidden"
        data-testid="permission-search"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("access.searchClear", "Clear search")}
          className="absolute end-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}

/** "3 permissions" while searching. */
export function SearchCount({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <p className="text-xs text-muted-foreground" role="status">
      {t("access.searchCount", { count, defaultValue_one: "{{count}} permission", defaultValue_other: "{{count}} permissions" })}
    </p>
  );
}

export function SearchEmpty({ query }: { query: string }) {
  const { t } = useTranslation();
  return (
    <p className="rounded-xl border bg-card px-4 py-6 text-center text-sm text-muted-foreground" role="status">
      {t("access.searchEmpty", { query: query.trim(), defaultValue: "No permission matches “{{query}}”" })}
    </p>
  );
}
