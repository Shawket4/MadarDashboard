import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type OnChangeFn,
  type Row,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { Pager, pagerShows } from "@/components/app/pager";
import { OverflowText } from "@/components/ui/overflow-text";
import { getErrorMessage } from "@/data/api/errors";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePaging, type Paging } from "@/hooks/use-paging";
import { pagingView } from "@/lib/paging";
import { DISTANCE, recipes, useStagger } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { intent } from "@/lib/prefetch/intent";
import { useSearchInput, type DataTableUrlState } from "@/data/scope/use-list-filters";

/**
 * The one record table (POS SPEC §8).
 *
 * - Header: 11/600 tracked muted labels, hairline under it, sticky under the
 *   app bar while the page scrolls.
 * - Rows: 56 tall, hairlines, no zebra. Selected row = accent wash + ink rail.
 * - Figures: column `meta.numeric` → mono, tabular, end-aligned, bidi-isolated.
 * - State is REQUIRED: `loading` draws skeleton rows in the table's own grid,
 *   `error` draws ErrorState with Retry (a failed load is never "empty"),
 *   an empty list draws `emptyState`.
 * - Paging is the shared pager (`Pager`, `usePaging`): every table pages the
 *   same way, at the device's rows per page. A table pages the rows it is
 *   given (client-side) unless the page passes `serverPaging`.
 * - Optional: expandable rows, trailing row actions.
 * - Phone: each row collapses to a stacked card (or `renderMobileCard`).
 */

export interface DataTableColumnMeta {
  /** Label for the column-visibility menu and the phone card. */
  label?: string;
  align?: "start" | "end" | "center";
  /** Money, counts, refs, times: mono tabular figures, end-aligned by default. */
  numeric?: boolean;
  /** Phone card role. `title` leads the card; `hidden` drops the cell. */
  phone?: "title" | "hidden" | "auto";
  /** Extra classes on this column's header and cells (e.g. a fixed width). */
  className?: string;
}

const metaOf = <T,>(column: Column<T, unknown>) =>
  (column.columnDef.meta as DataTableColumnMeta | undefined) ?? {};

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  loading?: boolean;
  /** A failed load. Pass the query error; the table shows ErrorState + Retry. */
  error?: unknown;
  onRetry?: () => void;
  emptyState?: ReactNode;
  onRowClick?: (row: TData) => void;
  /** Rows that `onRowClick` opens; the rest are plain rows (no pointer, no focus stop). All, if left out. */
  isRowClickable?: (row: TData) => boolean;
  getRowId?: (row: TData) => string;
  /** Highlights one row (split views, the row whose sheet is open). */
  selectedRowId?: string | null;
  /** Expandable rows: return content to show under a row, or null for none. */
  renderExpanded?: (row: TData) => ReactNode;
  /** Trailing per-row actions (icon buttons, a "…" menu). Clicks don't open the row. */
  rowActions?: (row: TData) => ReactNode;
  /** Extra toolbar controls (filters) rendered between search and view options. */
  toolbar?: ReactNode;
  /** Show a global search input with this placeholder. */
  searchPlaceholder?: string;
  /** Render a card per row on mobile (overrides the automatic stacked card). */
  renderMobileCard?: (row: TData) => ReactNode;
  /** Prefetch this row's detail query on hover/focus (predictive loading). */
  onRowPrefetch?: (row: TData) => void;
  /** Warm a page's read on intent (the pager's Next and numbers): server-paged lists. */
  onPrefetchPage?: (page: number) => void;
  /**
   * The server pages: `data` is ONE page. Pass the list's `usePaging()` with
   * what the endpoint counted: `total` (rows in the whole filtered list), or
   * for an endpoint that counts nothing, `hasMore` (rows exist past this page).
   */
  serverPaging?: Paging & { total?: number | null; hasMore?: boolean };
  /**
   * `data` is a window of the list from the newest (`useRowWindow`), paged
   * here: rows exist past it while `hasMore`, and paging past the window
   * calls `onMore` to widen it.
   */
  more?: { hasMore: boolean; loading?: boolean; onMore: () => void };
  /** Hide the column-visibility menu. */
  hideViewOptions?: boolean;
  /** Inside another card: no frame of its own. */
  framed?: boolean;
  className?: string;
  /** The search/filters row, e.g. its gutter when the table runs edge to edge in a card. */
  toolbarClassName?: string;
  /**
   * Put the search box, sort and (client-side) page in the URL, so they
   * survive navigation: `urlState={tableStateFrom(filters)}` from
   * `useListFilters`. Without it the table keeps them in local state.
   */
  urlState?: DataTableUrlState;
}

const noop = () => {};

export function DataTable<TData, TValue>({
  columns,
  data,
  loading,
  error,
  onRetry,
  emptyState,
  onRowClick,
  isRowClickable,
  getRowId,
  selectedRowId,
  renderExpanded,
  rowActions,
  toolbar,
  searchPlaceholder,
  renderMobileCard,
  onRowPrefetch,
  onPrefetchPage,
  serverPaging,
  more,
  hideViewOptions,
  framed = true,
  className,
  toolbarClassName,
  urlState,
}: DataTableProps<TData, TValue>) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const uid = useId();
  // A row warms what it opens on intent (hover after a pause, focus, pointerdown at once: lib/prefetch/intent).
  const rowIntent = (row: Row<TData>) => (onRowPrefetch ? intent(`${uid}:${row.id}`, () => onRowPrefetch(row.original)) : null);
  const titleId = (rowId: string) => `${uid}-title-${rowId}`;
  // The click handler for this row, or none when the row opens nothing.
  const clickOf = (row: Row<TData>) => (onRowClick && (isRowClickable?.(row.original) ?? true) ? onRowClick : undefined);
  const [localSorting, setLocalSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  // The box answers every keystroke; with `urlState` the URL follows, debounced.
  const [globalFilter, setGlobalFilter] = useSearchInput(urlState?.search ?? "", urlState?.onSearchChange ?? noop);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // URL-bound sort when the page passes it, local state otherwise.
  const sortingInUrl = !!urlState?.sorting && !!urlState.onSortingChange;
  const sorting = sortingInUrl ? urlState!.sorting! : localSorting;
  const onSortingChange: OnChangeFn<SortingState> = (u) => {
    const next = typeof u === "function" ? u(sorting) : u;
    if (sortingInUrl) urlState!.onSortingChange!(next);
    else setLocalSorting(next);
  };

  // The page and rows per page: the page's own (server paging), else this
  // table's, in the URL when the page binds it there.
  const pageInUrl = !serverPaging && !!urlState?.paging;
  const ownPaging = usePaging({ url: serverPaging ? undefined : urlState?.paging });
  const paging = serverPaging ?? ownPaging;

  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      // The box keeps what was typed; the filter ignores outer spaces ("meal " finds Staff Meal).
      globalFilter: globalFilter.trim(),
    },
    onSortingChange,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // Every row the table holds after its own search and sort; the pager cuts
  // one page of them, unless the server already did.
  const held = table.getRowModel().rows;
  const view = serverPaging
    ? pagingView({ page: paging.page, size: paging.size, total: serverPaging.total, shown: held.length, hasMore: serverPaging.hasMore })
    : pagingView({ page: paging.page, size: paging.size, total: held.length, hasMore: more?.hasMore });
  const rows = serverPaging ? held : held.slice(view.from > 0 ? view.from - 1 : 0, view.to);

  // Other rows (a search, a sort, a filter) start on page 1, as the reader
  // expects; a URL-bound page is reset by the filters that own it, and a
  // server page by its list.
  const { setPage } = paging;
  const resetKey = `${globalFilter.trim()}|${JSON.stringify(sorting)}|${JSON.stringify(columnFilters)}`;
  const [lastResetKey, setLastResetKey] = useState(resetKey);
  if (lastResetKey !== resetKey) {
    setLastResetKey(resetKey);
    if (!serverPaging && !pageInUrl && paging.page !== 1) setPage(1);
  }

  // A restored page past the end (rows were deleted meanwhile): the last real
  // page, written back so the URL says what is shown.
  const settled = !loading && data.length > 0 && !more?.hasMore && (serverPaging ? serverPaging.total != null : true);
  const writesBack = pageInUrl || !!serverPaging;
  useEffect(() => {
    if (writesBack && settled && paging.page !== view.page) setPage(view.page);
  }, [writesBack, settled, paging.page, view.page, setPage]);

  // Paging past a window of rows widens it; the page waits on the last one held.
  const onPageChange = (page: number) => {
    if (more?.hasMore && page > Math.ceil(held.length / view.size)) more.onMore();
    setPage(page);
  };

  const visibleColumns = table.getVisibleLeafColumns();
  const hideableColumns = table.getAllColumns().filter((c) => c.getCanHide() && metaOf(c).label);
  const hasExpand = !!renderExpanded;
  const hasActions = !!rowActions;
  const colSpan = visibleColumns.length + (hasExpand ? 1 : 0) + (hasActions ? 1 : 0);

  // Sticky header needs a non-scrolling ancestor; only fall back to horizontal
  // scrolling when the table is genuinely wider than its frame.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const check = () => {
      const tableEl = el.firstElementChild as HTMLElement | null;
      setOverflows(!!tableEl && tableEl.scrollWidth > el.clientWidth + 1);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [isMobile, loading, rows.length, colSpan]);

  // Row arrival: the visible rows arrive once, when the table first has rows
  // (at mount, or when its first load lands), legible from their first frame
  // and staggered within STAGGER.productMaxTotal. Later data (another page, a
  // filter, a refetch) just shows: the rows are the content, not a show.
  const [arrived, setArrived] = useState(false);
  if (!arrived && !loading && rows.length > 0) setArrived(true);
  const rowsRef = useRef<HTMLElement>(null);
  useStagger(rowsRef, { selector: ":scope > [data-row]", when: arrived, replayKey: arrived, recipe: recipes.arrive(DISTANCE.xs) });

  const toggleExpanded = (id: string) => setExpanded((s) => ({ ...s, [id]: !s[id] }));

  const cellAlign = (meta: DataTableColumnMeta) =>
    meta.align === "end" || (meta.numeric && meta.align !== "start" && meta.align !== "center")
      ? "text-end"
      : meta.align === "center"
        ? "text-center"
        : "text-start";

  const frame = framed ? "rounded-2xl border bg-card" : "";

  // ── Body states ──────────────────────────────────────────────────────────
  const errorNode =
    error && !loading ? (
      <ErrorState
        message={typeof error === "string" ? error : getErrorMessage(error)}
        onRetry={onRetry}
        className={framed ? undefined : "border-0 bg-transparent"}
      />
    ) : null;

  const emptyNode =
    !loading && !error && rows.length === 0
      ? (emptyState ?? <EmptyState icon={Search} title={t("common.noResults", "No results found")} />)
      : null;

  const renderPhoneCard = (row: Row<TData>, stretched = false) => {
    if (renderMobileCard) return renderMobileCard(row.original);
    const cells = row.getVisibleCells().filter((c) => metaOf(c.column).phone !== "hidden");
    const titleCell = cells.find((c) => metaOf(c.column).phone === "title") ?? cells[0];
    const rest = cells.filter((c) => c !== titleCell);
    return (
      <div
        className={cn(
          "rounded-2xl border bg-card p-4",
          selectedRowId && row.id === selectedRowId && "border-foreground/30 bg-accent",
          // Under a stretched row button: taps on text reach it, while the
          // card's own controls (a cell's button, a link) stay on top.
          stretched &&
            "pointer-events-none relative z-[2] [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_[role=checkbox]]:pointer-events-auto",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div id={titleId(row.id)} className="min-w-0 text-base font-semibold">
            {titleCell ? flexRender(titleCell.column.columnDef.cell, titleCell.getContext()) : null}
          </div>
          {rowActions ? (
            // Above the row's stretched button (below), so the actions stay clickable.
            <div className="relative z-10 -me-2 -mt-1 flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
              {rowActions(row.original)}
            </div>
          ) : null}
        </div>
        {rest.length ? (
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {rest.map((cell) => {
              const meta = metaOf(cell.column);
              const header = cell.column.columnDef.header;
              // Never the column's internal id: a labelless "actions" column
              // reads "Actions", any other labelless column shows no caption.
              const isActions = cell.column.id === "actions";
              const label =
                meta.label ??
                (typeof header === "string" ? header : isActions ? t("common.actions", "Actions") : undefined);
              const labelId = `${titleId(row.id)}-${cell.column.id}`;
              return (
                <div key={cell.id} className="min-w-0">
                  {label ? (
                    <dt id={labelId} className="text-xs text-muted-foreground">
                      {label}
                    </dt>
                  ) : null}
                  {isActions ? (
                    // The row's controls, named "Actions" + the card's title
                    // ("Actions Delta Mills") for a screen reader.
                    <dd className="mt-0.5 min-w-0">
                      <div role="group" aria-labelledby={`${labelId} ${titleId(row.id)}`}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </div>
                    </dd>
                  ) : meta.numeric ? (
                    // Numbers (money among them) are never truncated: they wrap.
                    <dd className="mt-0.5 min-w-0 font-mono tabular-nums break-words">
                      <bdi>{flexRender(cell.column.columnDef.cell, cell.getContext())}</bdi>
                    </dd>
                  ) : (
                    <OverflowText as="dd" className="mt-0.5 min-w-0">
                      <bdi>{flexRender(cell.column.columnDef.cell, cell.getContext())}</bdi>
                    </OverflowText>
                  )}
                </div>
              );
            })}
          </dl>
        ) : null}
        {hasExpand && expanded[row.id] ? <div className="mt-3 border-t pt-3">{renderExpanded!(row.original)}</div> : null}
      </div>
    );
  };

  const header = (
    <thead>
      {table.getHeaderGroups().map((hg) => (
        <tr key={hg.id}>
          {hg.headers.map((h) => {
            const meta = metaOf(h.column);
            return (
              <th
                key={h.id}
                scope="col"
                className={cn(
                  "sticky top-14 z-10 h-11 border-b bg-card px-3 align-middle text-[11px] font-semibold tracking-[0.06em] whitespace-nowrap text-muted-foreground uppercase first:ps-5 last:pe-5",
                  !framed && "bg-transparent",
                  overflows && "static",
                  cellAlign(meta),
                  meta.className,
                )}
              >
                {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
              </th>
            );
          })}
          {hasActions ? (
            <th
              scope="col"
              className={cn("sticky top-14 z-10 h-11 w-px border-b bg-card pe-5", overflows && "static", !framed && "bg-transparent")}
            >
              <span className="sr-only">{t("common.actions", "Actions")}</span>
            </th>
          ) : null}
          {hasExpand ? (
            <th
              scope="col"
              className={cn("sticky top-14 z-10 h-11 w-12 border-b bg-card pe-3", overflows && "static", !framed && "bg-transparent")}
            >
              <span className="sr-only">{t("common.details", "Details")}</span>
            </th>
          ) : null}
        </tr>
      ))}
    </thead>
  );

  const skeletonRows = Array.from({ length: 6 }).map((_, i) => (
    <tr key={`sk-${i}`} className="border-b last:border-0" aria-hidden>
      {Array.from({ length: colSpan }).map((__, j) => (
        <td key={j} className="h-14 px-3 first:ps-5 last:pe-5">
          <Skeleton className={cn("h-4", j === 0 ? "w-3/4" : "w-1/2", "max-w-40")} />
        </td>
      ))}
    </tr>
  ));

  return (
    <div data-slot="data-table" className={cn("space-y-3", className)}>
      {/* Toolbar */}
      {(searchPlaceholder || toolbar || (hideableColumns.length > 0 && !hideViewOptions)) && (
        <div className={cn("flex flex-wrap items-center gap-2", toolbarClassName)}>
          {searchPlaceholder ? (
            <div className="relative w-full sm:w-72">
              <Search
                aria-hidden
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 ps-9"
              />
            </div>
          ) : null}
          {toolbar}
          {hideableColumns.length > 0 && !isMobile && !hideViewOptions ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="ms-auto h-9">
                  <SlidersHorizontal aria-hidden />
                  {t("common.columns", "Columns")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {hideableColumns.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(v) => column.toggleVisibility(!!v)}
                    onSelect={(e) => e.preventDefault()}
                  >
                    {metaOf(column).label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      )}

      {/* Body */}
      {errorNode ? (
        errorNode
      ) : emptyNode ? (
        emptyNode
      ) : isMobile ? (
        <div ref={rowsRef as RefObject<HTMLDivElement>} className="space-y-2" aria-busy={loading || undefined}>
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
            : rows.map((row) => {
                const onClick = clickOf(row);
                return onClick && !renderMobileCard ? (
                  // A card can hold buttons (row actions, a cell's own button),
                  // so it can't be one <button> (a button inside a button is
                  // invalid HTML). The row's button is stretched over the card
                  // instead, named by the card's title, controls above it.
                  <div
                    key={row.id}
                    data-row
                    data-press="product"
                    className="relative rounded-2xl"
                    {...rowIntent(row)}
                  >
                    <button
                      type="button"
                      aria-labelledby={titleId(row.id)}
                      onClick={() => onClick(row.original)}
                      {...rowIntent(row)}
                      className="absolute inset-0 z-[1] rounded-2xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    />
                    {renderPhoneCard(row, true)}
                  </div>
                ) : onClick ? (
                  <button
                    key={row.id}
                    type="button"
                    data-row
                    data-press="product"
                    onClick={() => onClick(row.original)}
                    {...rowIntent(row)}
                    className="block w-full rounded-2xl text-start focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {renderPhoneCard(row)}
                  </button>
                ) : (
                  <div key={row.id} data-row {...rowIntent(row)}>
                    {renderPhoneCard(row)}
                  </div>
                );
              })}
        </div>
      ) : (
        <div
          ref={scrollRef}
          className={cn(frame, overflows ? "overflow-x-auto" : "overflow-x-clip")}
          aria-busy={loading || undefined}
        >
          <table className="w-full caption-bottom border-separate border-spacing-0 text-sm">
            {header}
            <tbody ref={rowsRef as RefObject<HTMLTableSectionElement>}>
              {loading
                ? skeletonRows
                : rows.map((row) => {
                    const selected = !!selectedRowId && row.id === selectedRowId;
                    const onClick = clickOf(row);
                    const isOpen = hasExpand && !!expanded[row.id];
                    const expandedContent = isOpen ? renderExpanded!(row.original) : null;
                    return (
                      <Fragment key={row.id}>
                        <tr
                          data-row
                          data-state={selected ? "selected" : undefined}
                          aria-selected={selectedRowId !== undefined ? selected : undefined}
                          onClick={() => onClick?.(row.original)}
                          {...rowIntent(row)}
                          onKeyDown={
                            onClick
                              ? (e) => {
                                  if (e.target !== e.currentTarget) return;
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    onClick(row.original);
                                  }
                                }
                              : undefined
                          }
                          tabIndex={onClick ? 0 : undefined}
                          className={cn(
                            "group/row transition-colors duration-fast",
                            "[&>td]:border-b [&:last-child>td]:border-b-0",
                            isOpen && "[&>td]:border-b-0",
                            onClick &&
                              "cursor-pointer hover:bg-accent/50 focus-visible:bg-accent/60 focus-visible:outline-none",
                            selected && "bg-accent hover:bg-accent",
                          )}
                        >
                          {row.getVisibleCells().map((cell, i) => {
                            const meta = metaOf(cell.column);
                            return (
                              <td
                                key={cell.id}
                                className={cn(
                                  "relative h-14 px-3 align-middle whitespace-nowrap first:ps-5 last:pe-5",
                                  cellAlign(meta),
                                  meta.numeric && "font-mono text-[13px] tabular-nums",
                                  meta.className,
                                )}
                              >
                                {i === 0 && selected ? (
                                  <span aria-hidden className="absolute inset-y-0 start-0 w-1 bg-primary" />
                                ) : null}
                                {meta.numeric ? (
                                  <bdi>{flexRender(cell.column.columnDef.cell, cell.getContext())}</bdi>
                                ) : (
                                  flexRender(cell.column.columnDef.cell, cell.getContext())
                                )}
                              </td>
                            );
                          })}
                          {hasActions ? (
                            <td className="h-14 w-px pe-5 text-end align-middle whitespace-nowrap">
                              <div
                                className="flex items-center justify-end gap-1"
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => e.stopPropagation()}
                              >
                                {rowActions!(row.original)}
                              </div>
                            </td>
                          ) : null}
                          {hasExpand ? (
                            <td className="h-14 w-12 pe-3 align-middle">
                              {renderExpanded!(row.original) !== null ? (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-expanded={isOpen}
                                  aria-label={t("common.details", "Details")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpanded(row.id);
                                  }}
                                >
                                  <ChevronDown
                                    aria-hidden
                                    className={cn(
                                      "transition-transform duration-base",
                                      isOpen && "rotate-180",
                                    )}
                                  />
                                </Button>
                              ) : null}
                            </td>
                          ) : null}
                        </tr>
                        {isOpen && expandedContent !== null ? (
                          <tr className="[&:not(:last-child)>td]:border-b">
                            <td colSpan={colSpan} className="bg-background/60 px-5 py-4">
                              {expandedContent}
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer: the shared pager */}
      {!error && !(loading && rows.length === 0) && pagerShows(view) ? (
        <Pager view={view} onPageChange={onPageChange} onSizeChange={paging.setSize} onPrefetchPage={onPrefetchPage} />
      ) : null}
    </div>
  );
}
