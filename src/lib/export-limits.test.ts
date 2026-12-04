/**
 * No export is cut short (owner, 2026-12-04): what each format holds, and how
 * a longer export is carried without losing a row.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PrintDoc } from "@/data/api/generated/models";
import { toast } from "@/components/ui/toast";
import { EXCEL_MAX_ROWS, PDF_MAX_ROWS, exportFile, pdfParts, sheetCapacity, sheetParts, type ExcelSheet } from "@/lib/excel";
import { setExportFormat } from "@/lib/export-format";

const downloadBlob = vi.fn();
vi.mock("@/lib/download", () => ({ downloadBlob: (...a: unknown[]) => downloadBlob(...a) }));

type Row = Record<string, unknown>;
const sheet = (rows: number, totals = false): ExcelSheet<Row> => ({
  name: "Orders",
  title: "Orders",
  totals,
  columns: [
    { header: "No", accessor: (r) => r.n as number, type: "integer", total: totals },
    { header: "Ref", accessor: (r) => `ZM-${String(r.n)}`, type: "text" },
  ],
  rows: Array.from({ length: rows }, (_, n) => ({ n })),
});

afterEach(() => {
  setExportFormat("xlsx");
  downloadBlob.mockClear();
});

describe("an Excel sheet past its row limit continues on further sheets", () => {
  it("a sheet holds 1,048,576 rows: the banner and header take 7, a totals row one more", () => {
    expect(EXCEL_MAX_ROWS).toBe(1_048_576);
    expect(sheetCapacity({})).toBe(1_048_569);
    expect(sheetCapacity({ totals: true })).toBe(1_048_568);
  });

  it("a sheet that fits is left as it is", () => {
    const s = sheet(1_000);
    expect(sheetParts(s)).toEqual([s]);
    expect(sheetParts(s, 1_000)).toEqual([s]);
  });

  it("a longer one is split in order, every row once, each part named", () => {
    const s = sheet(2_500, true);
    const parts = sheetParts(s, 1_000);
    expect(parts.map((p) => p.name)).toEqual(["Orders", "Orders (2)", "Orders (3)"]);
    expect(parts.map((p) => p.rows.length)).toEqual([1_000, 1_000, 500]);
    expect(parts.flatMap((p) => p.rows.map((r) => r.n))).toEqual(s.rows.map((r) => r.n));
    // Each part keeps the columns and its own totals row.
    expect(parts.every((p) => p.totals === true && p.columns === s.columns)).toBe(true);
  });

  it("a part's name stays inside Excel's 31 characters", () => {
    const long = { ...sheet(30), name: "A very long sheet name that Excel cuts" };
    const names = sheetParts(long, 10).map((p) => p.name);
    expect(names[1]).toBe("A very long sheet name that (2)");
    expect(names.every((n) => n.length <= 38 && (n === long.name || n.length <= 31))).toBe(true);
    expect(new Set(names).size).toBe(3);
  });
});

/** The rows the printer counts in a document (MadarRust `exports/pdf.rs` `row_count`). */
const counted = (doc: PrintDoc) =>
  doc.sheets.reduce(
    (n, s) => n + s.blocks.reduce((m, b) => m + (b.kind === "group" ? 1 : (b.rows?.length ?? 0) + (b.footer?.length ?? 0) + 1), 0),
    0,
  );
const table = (rows: number, extra: Partial<Extract<PrintDoc["sheets"][number]["blocks"][number], { kind: "table" }>> = {}) => ({
  kind: "table" as const,
  columns: [{ header: "No", width: 10, align: "center" as const }],
  rows: Array.from({ length: rows }, (_, i) => [String(i)]),
  ...extra,
});
const doc = (...blocks: PrintDoc["sheets"][number]["blocks"]): PrintDoc => ({
  filename: "orders-2026-12-04",
  rtl: false,
  sheets: [{ title: "Orders", subtitle: "", stats: [], landscape: true, blocks }],
});
const bodyRows = (docs: PrintDoc[]) =>
  docs.flatMap((d) => d.sheets.flatMap((s) => s.blocks.flatMap((b) => (b.kind === "table" ? (b.rows ?? []).map((r) => r[0]) : []))));

describe("a PDF past what the printer lays out is saved as several files", () => {
  it("the printer's limit is 10,000 rows a document", () => {
    expect(PDF_MAX_ROWS).toBe(10_000);
  });

  it("a document that fits is one file, untouched", () => {
    const d = doc(table(9_999));
    expect(counted(d)).toBe(10_000);
    expect(pdfParts(d)).toEqual([d]);
  });

  it("a long table runs on file after file: every row once, in order, each file within the limit", () => {
    const d = doc(table(25_000, { totals: ["TOTALS"], footer: [["cost"]] }));
    const parts = pdfParts(d);
    expect(parts.map((p) => p.filename)).toEqual([
      "orders-2026-12-04-part-1-of-3",
      "orders-2026-12-04-part-2-of-3",
      "orders-2026-12-04-part-3-of-3",
    ]);
    expect(parts.every((p) => counted(p) <= PDF_MAX_ROWS)).toBe(true);
    expect(bodyRows(parts)).toEqual(Array.from({ length: 25_000 }, (_, i) => String(i)));
    // The header is on every part; the footer and the totals stay with the last rows.
    const tables = parts.map((p) => p.sheets[0].blocks[0]);
    expect(tables.every((t) => t.kind === "table" && t.columns.length === 1)).toBe(true);
    expect(tables.map((t) => (t.kind === "table" ? (t.totals ?? null) : null))).toEqual([null, null, ["TOTALS"]]);
    expect(tables.map((t) => (t.kind === "table" ? (t.footer ?? []).length : 0))).toEqual([0, 0, 1]);
    // Every file opens with the sheet's head.
    expect(parts.every((p) => p.sheets[0].title === "Orders")).toBe(true);
  });

  it("small tables are never cut: one that does not fit starts the next file", () => {
    const d = doc({ kind: "group", text: "Hot" }, table(40), table(40), { kind: "group", text: "Cold" }, table(40));
    const parts = pdfParts(d, 100);
    expect(parts).toHaveLength(2);
    expect(parts.every((p) => counted(p) <= 100)).toBe(true);
    expect(bodyRows(parts)).toHaveLength(120);
    expect(parts.flatMap((p) => p.sheets[0].blocks.map((b) => b.kind))).toEqual(["group", "table", "table", "group", "table"]);
  });

  it("a table that ends exactly at the limit, and one row either side of it", () => {
    for (const rows of [98, 99, 100, 199, 200]) {
      const parts = pdfParts(doc(table(rows)), 100);
      expect(parts.every((p) => counted(p) <= 100)).toBe(true);
      expect(bodyRows(parts)).toEqual(Array.from({ length: rows }, (_, i) => String(i)));
    }
  });

  it("the PDF export sends each file in turn and says how many", async () => {
    const api = await import("@/data/api/generated/api");
    const render = vi.spyOn(api, "renderPdf").mockResolvedValue(new Blob(["%PDF-1.7"]) as never);
    setExportFormat("pdf");
    try {
      await exportFile({ filename: "orders", sheets: [sheet(25_000)] });
      expect(render).toHaveBeenCalledTimes(3);
      const sent = render.mock.calls.map((c) => c[0] as PrintDoc);
      expect(sent.every((d) => counted(d) <= PDF_MAX_ROWS)).toBe(true);
      expect(bodyRows(sent)).toHaveLength(25_000);
      expect(downloadBlob.mock.calls.map((c) => c[1])).toEqual([
        expect.stringMatching(/^orders-\d{4}-\d{2}-\d{2}-part-1-of-3\.pdf$/),
        expect.stringMatching(/-part-2-of-3\.pdf$/),
        expect.stringMatching(/-part-3-of-3\.pdf$/),
      ]);
      expect(vi.mocked(toast.success).mock.calls.at(-1)?.[0]).toBe("Exported 25,000 rows as 3 PDF files: one PDF holds 10,000 rows.");
    } finally {
      render.mockRestore();
    }
  });
});

describe("a CSV has no limit", () => {
  it("60,000 rows, written in slices, are all in the file once and in order", async () => {
    setExportFormat("csv");
    await exportFile({ filename: "orders", sheets: [sheet(60_000)] });
    const [blob, name] = downloadBlob.mock.calls.at(-1)!;
    expect(name).toMatch(/^orders-\d{4}-\d{2}-\d{2}\.csv$/);
    // The byte-order mark first (`text()` drops it), then the data.
    expect([...new Uint8Array(await (blob as Blob).slice(0, 3).arrayBuffer())]).toEqual([0xef, 0xbb, 0xbf]);
    const lines = (await (blob as Blob).text()).split("\r\n");
    expect(lines[0]).toBe("No,Ref");
    expect(lines.at(-1)).toBe("");
    expect(lines).toHaveLength(60_002);
    expect(lines[1]).toBe("0,ZM-0");
    expect(lines[5_000]).toBe("4999,ZM-4999");
    expect(lines[5_001]).toBe("5000,ZM-5000");
    expect(lines[60_000]).toBe("59999,ZM-59999");
  });
});

describe("a workbook far past the old 50,000-row ceiling", () => {
  it("is built whole: 60,000 rows on its sheet, header on row 7", async () => {
    setExportFormat("xlsx");
    await exportFile({ filename: "orders", sheets: [sheet(60_000, true)] });
    const [blob, name] = downloadBlob.mock.calls.at(-1)!;
    expect(name).toMatch(/^orders-\d{4}-\d{2}-\d{2}\.xlsx$/);
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await (blob as Blob).arrayBuffer());
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Orders"]);
    const ws = wb.worksheets[0];
    expect(ws.getRow(7).getCell(1).value).toBe("No");
    expect(ws.getRow(8).getCell(1).value).toBe(0);
    expect(ws.getRow(60_007).getCell(1).value).toBe(59_999);
    // 7 rows of head, 60,000 of data, the totals row.
    expect(ws.rowCount).toBe(60_008);
    expect(vi.mocked(toast.success).mock.calls.at(-1)?.[0]).toBe("Exported 60000 rows");
  }, 120_000);
});
