import { act, fireEvent, render, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const shakes: unknown[] = [];
vi.mock("@/lib/motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/motion")>()),
  useShake: (_ref: unknown, signal: unknown) => void shakes.push(signal),
}));

// A workbook that cannot be built: exceljs with no Workbook constructor. Every level the export
// looks at is named (a missing key on a vi.mock factory throws instead of reading as undefined).
vi.mock("exceljs", () => ({ Workbook: undefined, default: { Workbook: undefined, default: { Workbook: undefined } } }));

import { toast } from "@/components/ui/toast";
import { exportFile, toastExportError } from "@/lib/excel";
import { exportVia, openExportPanel } from "@/test/export-panel";

import { ExportButton } from "./export-button";
import { getExportFormat, setExportFormat } from "@/lib/export-format";

const radios = (panel: HTMLElement, group: string) =>
  within(within(panel).getByRole("radiogroup", { name: group })).getAllByRole("radio");

describe("ExportButton", () => {
  beforeEach(() => {
    shakes.length = 0;
    setExportFormat("xlsx");
  });

  it("shakes when the export rejects, and swallows the rejection", async () => {
    const onExport = vi.fn().mockRejectedValue(new Error("disk full"));
    render(<ExportButton onExport={onExport} />);
    await exportVia();
    await waitFor(() => expect(shakes.at(-1)).toBe(1));
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it("stays still when the export succeeds", async () => {
    const onExport = vi.fn().mockResolvedValue(undefined);
    render(<ExportButton onExport={onExport} />);
    await exportVia();
    await waitFor(() => expect(onExport).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(shakes.every((s) => s === 0)).toBe(true);
  });

  it("a workbook that fails to build shakes the button, with exactly one toast", async () => {
    vi.mocked(toast.error).mockClear();
    // The export logs why it failed; that log is part of what is checked here, not noise.
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    // The shape of every export handler: toast once, rethrow for the shake.
    const onExport = async () => {
      try {
        await exportFile({
          filename: "x",
          sheets: [{ name: "s", title: "s", rows: [{ a: 1 }], columns: [{ header: "a", accessor: (r: Record<string, unknown>) => r.a as number, type: "number" }] }],
        });
      } catch (e) {
        toastExportError(e);
        throw e;
      }
    };
    render(<ExportButton onExport={onExport} />);
    await exportVia({ format: "Excel" });
    await waitFor(() => expect(shakes.at(-1)).toBe(1));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(vi.mocked(toast.error).mock.calls[0][0]).toMatch(/Export failed/);
    expect(logged).toHaveBeenCalledWith("Excel export failed", expect.any(Error));
    logged.mockRestore();
  });

  it("a failed fetch before the workbook toasts its own message once", async () => {
    vi.mocked(toast.error).mockClear();
    const onExport = async () => {
      try {
        throw new Error("network down");
      } catch (e) {
        toastExportError(e);
        throw e;
      }
    };
    render(<ExportButton onExport={onExport} />);
    await exportVia();
    await waitFor(() => expect(shakes.at(-1)).toBe(1));
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it("one file: the format, then Download in it; the format is remembered", async () => {
    const formats: string[] = [];
    // The export reads the format at the moment it runs.
    const onExport = vi.fn().mockImplementation(() => void formats.push(getExportFormat()));
    render(<ExportButton onExport={onExport} />);
    const panel = await openExportPanel();
    // No file list and no sheet: there is only the one.
    expect(within(panel).queryByRole("radiogroup", { name: "File" })).toBeNull();
    // Every export offers all three.
    expect(radios(panel, "Format").map((r) => r.textContent)).toEqual(["Excel", "PDF", "CSV"]);
    fireEvent.click(within(panel).getByRole("radio", { name: "PDF" }));
    expect(getExportFormat()).toBe("pdf");
    fireEvent.click(within(panel).getByRole("button", { name: "Download PDF" }));
    await waitFor(() => expect(onExport).toHaveBeenCalledTimes(1));
    expect(formats).toEqual(["pdf"]);
    // Next time it opens on PDF, and CSV is remembered the same way.
    const again = await openExportPanel();
    expect(within(again).getByRole("radio", { name: "PDF" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(within(again).getByRole("radio", { name: "CSV" }));
    expect(getExportFormat()).toBe("csv");
    fireEvent.click(within(again).getByRole("button", { name: "Download CSV" }));
    await waitFor(() => expect(formats).toEqual(["pdf", "csv"]));
  });

  it("a PDF or CSV of a workbook with several sheets asks which, and hands the pick to the export", async () => {
    const onExport = vi.fn();
    render(<ExportButton onExport={onExport} sheets={["Items", "Categories", "Addons"]} />);
    let panel = await openExportPanel();
    // Excel is the whole workbook: no sheet to choose.
    expect(within(panel).queryByRole("radiogroup", { name: "Sheet" })).toBeNull();
    fireEvent.click(within(panel).getByRole("radio", { name: "PDF" }));
    expect(radios(panel, "Sheet").map((r) => r.textContent)).toEqual(["Items", "Categories", "Addons"]);
    expect(within(panel).getByRole("radio", { name: "Items" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(within(panel).getByRole("radio", { name: "Categories" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Download PDF" }));
    await waitFor(() => expect(onExport).toHaveBeenCalledWith({ sheet: 1 }));
    // A CSV asks the same, and keeps the sheet chosen.
    panel = await openExportPanel();
    fireEvent.click(within(panel).getByRole("radio", { name: "CSV" }));
    expect(within(panel).getByRole("radio", { name: "Categories" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(within(panel).getByRole("button", { name: "Download CSV" }));
    await waitFor(() => expect(onExport).toHaveBeenLastCalledWith({ sheet: 1 }));
    // In Excel the pick is not passed: the workbook is every sheet.
    panel = await openExportPanel();
    fireEvent.click(within(panel).getByRole("radio", { name: "Excel" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Download Excel" }));
    await waitFor(() => expect(onExport).toHaveBeenLastCalledWith({}));
  });

  it("a sheet of tables has no CSV: the CSV is the other sheet, without asking", async () => {
    const onExport = vi.fn();
    render(<ExportButton onExport={onExport} sheets={[{ label: "Recipe tables", csv: false }, "Ingredient lines"]} />);
    let panel = await openExportPanel();
    fireEvent.click(within(panel).getByRole("radio", { name: "PDF" }));
    expect(radios(panel, "Sheet").map((r) => r.textContent)).toEqual(["Recipe tables", "Ingredient lines"]);
    fireEvent.click(within(panel).getByRole("radio", { name: "CSV" }));
    expect(within(panel).queryByRole("radiogroup", { name: "Sheet" })).toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: "Download CSV" }));
    await waitFor(() => expect(onExport).toHaveBeenCalledWith({ sheet: 1 }));
    panel = await openExportPanel();
    fireEvent.click(within(panel).getByRole("radio", { name: "PDF" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Download PDF" }));
    await waitFor(() => expect(onExport).toHaveBeenLastCalledWith({ sheet: 0 }));
  });

  it("several files: the panel lists them, and each runs (and shakes) like the page's own", async () => {
    const onExport = vi.fn().mockResolvedValue(undefined);
    const recipes = vi.fn().mockRejectedValue(new Error("no"));
    render(
      <ExportButton
        onExport={onExport}
        fileLabel="Menu"
        more={[{ key: "r", label: "Recipes with costs", onExport: recipes, sheets: [{ label: "Recipe tables", csv: false }, "Ingredient lines"] }]}
      />,
    );
    const panel = await openExportPanel();
    expect(radios(panel, "File").map((r) => r.textContent)).toEqual(["Menu", "Recipes with costs"]);
    expect(within(panel).getByRole("radio", { name: "Menu" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(within(panel).getByRole("radio", { name: "Recipes with costs" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Download Excel" }));
    await waitFor(() => expect(recipes).toHaveBeenCalledWith({}));
    await waitFor(() => expect(shakes.at(-1)).toBe(1));
    expect(onExport).not.toHaveBeenCalled();
    // The file stays picked for the next export.
    await exportVia({ format: "CSV" });
    await waitFor(() => expect(recipes).toHaveBeenLastCalledWith({ sheet: 1 }));
  });
});

// ── A large export asks first and never refuses; a running one shows progress and cancels ──

import { screen } from "@testing-library/react";
import i18n from "@/i18n";
import { ExportCancelled, fetchAllPages } from "@/lib/export-all";

/** An endpoint over `total` rows, 500 a request, as `fetchAllPages` walks it. */
const walk = (total: number) => (offset: number, limit: number) =>
  Promise.resolve({ rows: Array.from({ length: Math.max(0, Math.min(limit, total - offset)) }, (_, i) => offset + i), total });

describe("ExportButton, a large export", () => {
  beforeEach(() => {
    shakes.length = 0;
    setExportFormat("xlsx");
    vi.mocked(toast.info).mockClear();
  });

  it("below the threshold there is no dialog: one click exports", async () => {
    const onExport = vi.fn().mockResolvedValue(undefined);
    render(<ExportButton onExport={onExport} rowCount={4_999} />);
    await exportVia();
    await waitFor(() => expect(onExport).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("Export anyway")).not.toBeInTheDocument();
  });

  it("an unknown count starts at once, with no dialog", async () => {
    const onExport = vi.fn().mockResolvedValue(undefined);
    render(<ExportButton onExport={onExport} />);
    await exportVia();
    await waitFor(() => expect(onExport).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("Export anyway")).not.toBeInTheDocument();
  });

  it("at the threshold it asks: the row count, that it may take a while, and to narrow the filters", async () => {
    const onExport = vi.fn().mockResolvedValue(undefined);
    render(<ExportButton onExport={onExport} rowCount={5_000} />);
    await exportVia();
    const dialog = await screen.findByRole("dialog", { name: "Export 5,000 rows?" });
    expect(dialog).toHaveTextContent("This export has 5,000 rows and may take a while.");
    expect(dialog).toHaveTextContent("Narrow the filters (dates, branch) for a smaller file.");
    // Nothing has started.
    expect(onExport).not.toHaveBeenCalled();
  });

  it("“Export anyway” writes every row", async () => {
    const written: number[][] = [];
    const onExport = async () => void written.push(await fetchAllPages(walk(48_200), (r) => r));
    render(<ExportButton onExport={onExport} rowCount={48_200} />);
    await exportVia();
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Export 48,200 rows?" })).getByRole("button", { name: "Export anyway" }));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toHaveLength(48_200);
    expect(written[0][48_199]).toBe(48_199);
    await waitFor(() => expect(screen.queryByText("Export anyway")).not.toBeInTheDocument());
  });

  it("no row cap: an export far above the old 50,000 ceiling asks once, then writes every row", async () => {
    const written: number[][] = [];
    const onExport = vi.fn(async () => void written.push(await fetchAllPages(walk(120_500), (r) => r)));
    render(<ExportButton onExport={onExport} rowCount={120_500} />);
    await exportVia();
    // The dialog is the only prompt: one question, no refusal, nothing else to answer.
    const dialog = await screen.findByRole("dialog", { name: "Export 120,500 rows?" });
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    fireEvent.click(within(dialog).getByRole("button", { name: "Export anyway" }));
    await waitFor(() => expect(written).toHaveLength(1), { timeout: 10_000 });
    expect(written[0]).toHaveLength(120_500);
    expect(written[0][120_499]).toBe(120_499);
    expect(new Set(written[0]).size).toBe(120_500);
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(shakes.every((n) => n === 0)).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("“Change filters” closes it and exports nothing; so does Escape", async () => {
    const onExport = vi.fn().mockResolvedValue(undefined);
    render(<ExportButton onExport={onExport} rowCount={48_200} />);
    await exportVia();
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Export 48,200 rows?" })).getByRole("button", { name: "Change filters" }));
    await waitFor(() => expect(screen.queryByText("Export anyway")).not.toBeInTheDocument());
    await exportVia();
    fireEvent.keyDown(await screen.findByRole("dialog", { name: "Export 48,200 rows?" }), { key: "Escape" });
    await waitFor(() => expect(screen.queryByText("Export anyway")).not.toBeInTheDocument());
    expect(onExport).not.toHaveBeenCalled();
    expect(shakes.every((n) => n === 0)).toBe(true);
  });

  it("asks in Arabic too", async () => {
    await i18n.changeLanguage("ar");
    try {
      const onExport = vi.fn().mockResolvedValue(undefined);
      render(<ExportButton onExport={onExport} rowCount={48_200} />);
      const panel = await openExportPanel(/تصدير/);
      fireEvent.click(within(panel).getByRole("button", { name: /^تنزيل/ }));
      const dialog = await screen.findByRole("dialog", { name: "تصدير 48,200 صف؟" });
      expect(dialog).toHaveTextContent("ضيّق عوامل التصفية (التواريخ، الفرع) للحصول على ملف أصغر.");
      fireEvent.click(within(dialog).getByRole("button", { name: "تصدير على أي حال" }));
      await waitFor(() => expect(onExport).toHaveBeenCalledTimes(1));
    } finally {
      // The dialog is still mounted, and it re-reads its words.
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });

  it("the file picked in the panel carries its own count", async () => {
    const page = vi.fn().mockResolvedValue(undefined);
    const big = vi.fn().mockResolvedValue(undefined);
    render(<ExportButton onExport={page} rowCount={12} fileLabel="Menu" more={[{ key: "book", label: "Recipe book", onExport: big, rowCount: 20_000 }]} />);
    await exportVia({ file: "Recipe book" });
    expect(await screen.findByRole("dialog", { name: "Export 20,000 rows?" })).toBeInTheDocument();
    expect(big).not.toHaveBeenCalled();
  });
});

describe("ExportButton, an export in flight", () => {
  beforeEach(() => {
    shakes.length = 0;
    vi.mocked(toast.info).mockClear();
    vi.mocked(toast.error).mockClear();
  });

  it("shows the rows gathered, and Cancel stops the walk with nothing saved", async () => {
    // A walk that waits for the test between pages.
    let release: (() => void) | undefined;
    const gate = () => new Promise<void>((r) => (release = r));
    const saved = vi.fn();
    const onExport = async () => {
      try {
        const rows = await fetchAllPages(
          async (offset, limit) => {
            await gate();
            return walk(5_000)(offset, limit);
          },
          (r) => r,
        );
        saved(rows);
      } catch (e) {
        toastExportError(e);
        throw e;
      }
    };
    render(<ExportButton onExport={onExport} />);
    await exportVia();
    // Cancel is offered as soon as the export runs.
    const cancel = await screen.findByRole("button", { name: "Cancel export" });
    await waitFor(() => expect(release).toBeDefined());
    release!();
    expect(await screen.findByText("500 of 5,000 rows")).toBeInTheDocument();
    fireEvent.click(cancel);
    release!();
    await waitFor(() => expect(toast.info).toHaveBeenCalledWith("Export cancelled. Nothing was saved."));
    expect(saved).not.toHaveBeenCalled();
    // Not a failure: no error toast, no shake, and the button is back.
    expect(toast.error).not.toHaveBeenCalled();
    expect(shakes.every((n) => n === 0)).toBe(true);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Cancel export" })).not.toBeInTheDocument());
    expect(new ExportCancelled().name).toBe("ExportCancelled");
  });
});
