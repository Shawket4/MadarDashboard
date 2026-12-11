import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_TZ } from "@/data/config/constants";
import { useAppStore } from "@/data/stores/app.store";
import { EXPORT_FONT, exportFile, toExcelDateSerial } from "@/lib/excel";
import { setExportFormat } from "@/lib/export-format";

const downloadBlob = vi.fn();
vi.mock("@/lib/download", () => ({ downloadBlob: (...a: unknown[]) => downloadBlob(...a) }));

/** Decode an Excel serial the way ExcelJS/Excel does, then read it with getUTC*
 *  to recover the wall-clock digits the cell will display. */
const decodeWallClock = (serial: number): Date =>
  new Date(Math.round((serial - 25569) * 86_400_000));

/** Expected wall-clock parts for `instant` in `tz`, via Intl (same IANA data). */
const wallParts = (instant: Date, tz: string) => {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  })
    .formatToParts(instant)
    .reduce<Record<string, string>>((a, x) => { a[x.type] = x.value; return a; }, {});
  return { y: +p.year, m: +p.month, d: +p.day, h: +(p.hour === "24" ? "0" : p.hour), min: +p.minute };
};

describe("toExcelDateSerial", () => {
  it("encodes the branch-local wall clock, not UTC (positive offset)", () => {
    const utc = new Date("2026-06-15T22:30:00Z"); // Cairo (+2/+3) → next day locally
    const decoded = decodeWallClock(toExcelDateSerial(utc, "Africa/Cairo"));
    const w = wallParts(utc, "Africa/Cairo");
    expect(decoded.getUTCFullYear()).toBe(w.y);
    expect(decoded.getUTCMonth() + 1).toBe(w.m);
    expect(decoded.getUTCDate()).toBe(w.d);
    expect(decoded.getUTCHours()).toBe(w.h);
    expect(decoded.getUTCMinutes()).toBe(w.min);
  });

  it("encodes the branch-local wall clock for a negative-offset zone", () => {
    const utc = new Date("2026-01-01T03:00:00Z"); // New York (−5) → previous day locally
    const decoded = decodeWallClock(toExcelDateSerial(utc, "America/New_York"));
    const w = wallParts(utc, "America/New_York");
    expect(decoded.getUTCFullYear()).toBe(w.y);
    expect(decoded.getUTCMonth() + 1).toBe(w.m);
    expect(decoded.getUTCDate()).toBe(w.d);
    expect(decoded.getUTCHours()).toBe(w.h);
  });

  it("differs from the naive UTC serial by exactly the zone offset", () => {
    const utc = new Date("2026-06-15T22:30:00Z");
    const naiveUtcSerial = 25569 + utc.getTime() / 86_400_000; // ExcelJS's old (buggy) result
    const cairo = toExcelDateSerial(utc, "Africa/Cairo");
    const offsetHours = (cairo - naiveUtcSerial) * 24;
    // Cairo is +2 (standard) or +3 (DST); the fix shifts the serial forward by that.
    expect([2, 3]).toContain(Math.round(offsetHours));
  });
});

describe("an export's file name", () => {
  // 00:30 on 1 November in Dubai (the shop), still 31 October in UTC.
  const shopsToday = () => {
    useAppStore.getState().setActiveTimezone("Asia/Dubai");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-31T20:30:00Z"));
  };
  afterEach(() => {
    vi.useRealTimers();
    useAppStore.getState().setActiveTimezone(APP_TZ);
    downloadBlob.mockClear();
  });
  const sheets = [{ name: "Orders", title: "Orders", columns: [{ header: "No", accessor: (r: Record<string, unknown>) => r.n as number, type: "integer" as const }], rows: [{ n: 1 }] }];

  it("carries the shop's today, not UTC's (CSV)", async () => {
    shopsToday();
    setExportFormat("csv");
    try {
      await exportFile({ filename: "orders", sheets });
    } finally {
      setExportFormat("xlsx");
    }
    expect(downloadBlob.mock.calls[0][1]).toBe("orders-2026-11-01.csv");
  });

  it("carries the shop's today, not UTC's (Excel)", async () => {
    shopsToday();
    await exportFile({ filename: "orders", sheets });
    expect(downloadBlob.mock.calls[0][1]).toBe("orders-2026-11-01.xlsx");
  });
});

/** The ink every export draws in (owner, 2026-11-25: "use ink for all export tokens"). */
const INK = "FF14181E";

describe("a sheet of tables", () => {
  afterEach(() => downloadBlob.mockClear());

  /** The workbook the last export downloaded, read back with ExcelJS. */
  const lastWorkbook = async () => {
    const blob = downloadBlob.mock.calls.at(-1)?.[0] as Blob;
    const mod = await import("exceljs");
    const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    return wb;
  };

  const sheet = {
    kind: "blocks" as const,
    name: "Recipes",
    title: "Recipes",
    stats: [{ label: "Items", value: 1, type: "number" as const }],
    widths: [30, 8, 14, 14],
    groups: [
      {
        group: "Coffee",
        blocks: [
          {
            title: "Latte",
            note: "Follows Flat white",
            header: ["Ingredient", "Unit", "Small", "Large"],
            rows: [
              ["Espresso beans", "g", { value: 18, type: "quantity" as const }, { value: 18.5, type: "quantity" as const }],
              ["Vanilla syrup", "ml", null, { value: 20, type: "quantity" as const }],
            ],
            footer: [["Cost", null, { value: 205, type: "money" as const }, { value: 285, type: "money" as const }]],
            caption: "How it's made: 1. Pull a double shot",
          },
        ],
      },
    ],
  };

  it("draws every sheet's head, then the group band and each table in order", async () => {
    await exportFile({ filename: "recipes", sheets: [sheet], doneMessage: "Exported 1 recipe" });
    const ws = (await lastWorkbook()).getWorksheet("Recipes")!;

    expect(ws.getCell("A1").value).toBe("Recipes"); // the banner, as on every sheet
    expect(String(ws.getCell("A2").value)).toMatch(/Generated/);
    expect(ws.getCell("A4").value).toBe("Items");
    expect(ws.getCell("A7").value).toBe("Coffee"); // the group band
    expect(ws.getCell("A7").fill).toMatchObject({ fgColor: { argb: INK } });
    expect(ws.getCell("A9").value).toMatchObject({
      richText: [{ text: "Latte" }, { text: "   Follows Flat white" }],
    });
    expect([1, 2, 3, 4].map((c) => ws.getCell(10, c).value)).toEqual(["Ingredient", "Unit", "Small", "Large"]);
    expect(ws.getCell(10, 1).fill).toMatchObject({ fgColor: { argb: INK } });
    expect([1, 2, 3, 4].map((c) => ws.getCell(11, c).value)).toEqual(["Espresso beans", "g", 18, 18.5]);
    expect(ws.getCell(11, 3).numFmt ?? "General").toBe("General"); // no fixed decimals
    expect(ws.getCell(12, 3).value).toBeNull(); // a size without the line is a blank, still striped
    expect(ws.getCell(12, 3).fill).toMatchObject({ fgColor: { argb: "FFFFFFFF" } });
    expect(ws.getCell(11, 3).fill).toMatchObject({ fgColor: { argb: "FFEDF2F3" } });
    expect(ws.getCell(13, 1).value).toBe("Cost");
    expect(ws.getCell(13, 3).value).toBe(2.05); // money is piastres ÷ 100
    expect(ws.getCell(13, 3).numFmt).toBe('#,##0.00 "EGP"');
    expect(ws.getCell(13, 3).border?.top).toMatchObject({ style: "thin" });
    expect(ws.getCell(13, 1).font?.bold).toBe(true);
    expect(ws.getCell("A14").value).toBe("How it's made: 1. Pull a double shot");
    expect(ws.getCell("A14").alignment?.wrapText).toBe(true);
    expect(ws.getCell(11, 1).alignment?.horizontal).toBe("left"); // the label column reads from the start
    expect(ws.getCell(11, 3).alignment?.horizontal).toBe("center");
  });

  it("counts tables, not rows, and says what it was told to", async () => {
    const { toast } = await import("@/components/ui/toast");
    await exportFile({ filename: "recipes", sheets: [sheet], doneMessage: "Exported 1 recipe" });
    expect(vi.mocked(toast.success).mock.calls.at(-1)?.[0]).toBe("Exported 1 recipe");
    vi.mocked(toast.error).mockClear();
    await exportFile({ filename: "recipes", sheets: [{ ...sheet, groups: [] }] });
    expect(toast.error).toHaveBeenCalledWith("Nothing to export");
  });

  it("leaves an ordinary sheet exactly where it was: header on row 7, data from row 8", async () => {
    await exportFile({
      filename: "orders",
      sheets: [{ name: "Orders", title: "Orders", columns: [{ header: "No", accessor: (r: Record<string, unknown>) => r.n as number, type: "integer" }], rows: [{ n: 4 }] }],
    });
    const ws = (await lastWorkbook()).getWorksheet("Orders")!;
    expect(ws.getCell("A7").value).toBe("No");
    expect(ws.getCell("A8").value).toBe(4);
    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: 7 });
  });
});

describe("the export palette", () => {
  afterEach(() => downloadBlob.mockClear());

  it("is ink on paper: every band, title and figure an export draws is ink", async () => {
    await exportFile({
      filename: "orders",
      sheets: [
        {
          name: "Orders",
          title: "Orders",
          stats: [{ label: "Revenue", value: 1250, type: "money" }],
          totals: true,
          columns: [{ header: "Total", accessor: (r: Record<string, unknown>) => r.n as number, type: "money", total: true }],
          rows: [{ n: 1250 }],
        },
      ],
    });
    const blob = downloadBlob.mock.calls.at(-1)?.[0] as Blob;
    const mod = await import("exceljs");
    const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    const ws = wb.getWorksheet("Orders")!;
    expect(ws.getCell("A1").font?.color?.argb).toBe(INK); // the banner title
    expect(ws.getCell("A5").font?.color?.argb).toBe(INK); // a stat figure
    expect(ws.getCell("A7").fill).toMatchObject({ fgColor: { argb: INK } }); // the header band
    expect(ws.getCell("A9").fill).toMatchObject({ fgColor: { argb: INK } }); // the totals band
    // No colour but ink, paper and its greys anywhere in the file's styles.
    const colours = new Set<string>();
    ws.eachRow({ includeEmpty: true }, (row) =>
      row.eachCell({ includeEmpty: true }, (c) => {
        if (c.font?.color?.argb) colours.add(c.font.color.argb);
        const f = c.fill as { fgColor?: { argb?: string } } | undefined;
        if (f?.fgColor?.argb) colours.add(f.fgColor.argb);
      }),
    );
    expect([...colours].sort()).toEqual([INK, "FF76828B", "FFEDF2F3", "FFFFFFFF"].sort().filter((c) => colours.has(c)));
    expect([...colours].every((c) => [INK, "FF76828B", "FFEDF2F3", "FFFFFFFF"].includes(c))).toBe(true);
    // One typeface, the dashboard's own, in every cell.
    const fonts = new Set<string>();
    ws.eachRow({ includeEmpty: true }, (row) => row.eachCell({ includeEmpty: true }, (c) => c.font?.name && fonts.add(c.font.name)));
    expect([...fonts]).toEqual([EXPORT_FONT]);
    expect(EXPORT_FONT).toBe("IBM Plex Sans Arabic");
  });
});


describe("stat pills", () => {
  afterEach(() => downloadBlob.mockClear());

  // The recipe book with costs on a menu whose widest drink has ONE size:
  // three columns (Ingredient, Unit, One size) and four pills. The pills were
  // spread over the table's columns, so the fourth merge overlapped the third
  // and the workbook failed to build ("Export failed").
  it("fit however few columns a sheet has", async () => {
    const { toast } = await import("@/components/ui/toast");
    vi.mocked(toast.error).mockClear();
    await exportFile({
      filename: "recipes",
      sheets: [
        {
          kind: "blocks",
          name: "Recipes",
          title: "Recipes",
          stats: ["Items", "With a recipe", "No recipe yet", "Sizes missing costs"].map((label, i) => ({ label, value: i, type: "number" as const })),
          widths: [34, 9, 15],
          groups: [{ group: "Tea", blocks: [{ title: "Mint tea", header: ["Ingredient", "Unit", "One size"], rows: [["Mint", "g", { value: 3, type: "quantity" as const }]] }] }],
        },
        {
          name: "Narrow",
          title: "Narrow",
          stats: ["A", "B", "C"].map((label) => ({ label, value: 1, type: "number" as const })),
          columns: [{ header: "Only", accessor: (r: Record<string, unknown>) => r.n as number, type: "integer" }],
          rows: [{ n: 1 }],
        },
      ],
    });
    expect(toast.error).not.toHaveBeenCalled();
    const blob = downloadBlob.mock.calls.at(-1)?.[0] as Blob;
    const mod = await import("exceljs");
    const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    const labels = (name: string) => {
      const ws = wb.getWorksheet(name)!;
      return [1, 2, 3, 4, 5, 6].map((c) => ws.getCell(4, c).value).filter((v) => v != null && v !== "");
    };
    expect(labels("Recipes")).toEqual(["Items", "With a recipe", "No recipe yet", "Sizes missing costs"]);
    expect(labels("Narrow")).toEqual(["A", "B", "C"]);
  });
});

describe("the PDF of an export", () => {
  it("is the same sheets, every value written out the way the dashboard shows it", async () => {
    const { toPrintDoc } = await import("@/lib/excel");
    const doc = toPrintDoc({
      filename: "Madar-Recipes",
      meta: "Coffee",
      sheets: [
        {
          kind: "blocks",
          name: "Recipes",
          title: "Recipes",
          stats: [{ label: "Items", value: 8, type: "number" }],
          widths: [34, 9, 15],
          groups: [
            {
              group: "Hot drinks",
              blocks: [
                {
                  title: "Latte",
                  note: "Follows Flat white",
                  header: ["Ingredient", "Unit", "One size"],
                  rows: [["Espresso beans", "g", { value: 18.5, type: "quantity" }]],
                  footer: [["Cost", null, { value: 2470, type: "money" }], ["Food cost", null, { value: 0.412, type: "percent" }]],
                  caption: "How it's made",
                },
              ],
            },
          ],
        },
        {
          name: "Lines",
          title: "Lines",
          totals: true,
          columns: [
            { header: "Item", accessor: (r: Record<string, unknown>) => r.item as string, type: "text" },
            { header: "Line cost", accessor: (r: Record<string, unknown>) => r.cost as number, type: "money", total: true },
          ],
          rows: [{ item: "Latte", cost: 1620 }, { item: "Latte", cost: 850 }],
        },
      ],
    });
    expect(doc.filename).toMatch(/^Madar-Recipes-\d{4}-\d{2}-\d{2}$/);
    expect(doc.rtl).toBe(false);
    const [book, lines] = doc.sheets;
    expect(book.subtitle).toMatch(/^Coffee {2}· {2}Generated: /);
    expect(book.stats).toEqual([{ label: "Items", value: "8" }]);
    expect(book.landscape).toBe(false);
    expect(book.blocks[0]).toEqual({ kind: "group", text: "Hot drinks" });
    expect(book.blocks[1]).toMatchObject({
      kind: "table",
      title: "Latte",
      note: "Follows Flat white",
      columns: [
        { header: "Ingredient", width: 34, align: "start" },
        { header: "Unit", width: 9, align: "center" },
        { header: "One size", width: 15, align: "center" },
      ],
      rows: [["Espresso beans", "g", "18.5"]],
      footer: [["Cost", "", "EGP 24.70"], ["Food cost", "", "41.2%"]],
      caption: "How it's made",
    });
    expect(lines.landscape).toBe(true);
    expect(lines.blocks[0]).toMatchObject({
      kind: "table",
      rows: [["Latte", "EGP 16.20"], ["Latte", "EGP 8.50"]],
      totals: ["TOTALS", "EGP 24.70"],
    });
  });

  it("goes out as a PDF when PDF is the chosen format", async () => {
    const api = await import("@/data/api/generated/api");
    const render = vi.spyOn(api, "renderPdf").mockResolvedValue(new Blob(["%PDF-1.7"]) as never);
    const { setExportFormat } = await import("@/lib/export-format");
    setExportFormat("pdf");
    try {
      await exportFile({ filename: "orders", sheets: [{ name: "Orders", title: "Orders", columns: [{ header: "No", accessor: (r: Record<string, unknown>) => r.n as number, type: "integer" }], rows: [{ n: 1 }] }] });
      expect(render).toHaveBeenCalledTimes(1);
      expect(render.mock.calls[0][0]).toMatchObject({ rtl: false, sheets: [{ title: "Orders" }] });
      expect(downloadBlob.mock.calls.at(-1)?.[1]).toMatch(/^orders-\d{4}-\d{2}-\d{2}\.pdf$/);
    } finally {
      setExportFormat("xlsx");
      render.mockRestore();
    }
  });

  it("prints the one sheet the panel picked, named after it past the first", async () => {
    const api = await import("@/data/api/generated/api");
    const render = vi.spyOn(api, "renderPdf").mockResolvedValue(new Blob(["%PDF-1.7"]) as never);
    const { setExportFormat } = await import("@/lib/export-format");
    const sheet = (name: string) => ({ name, title: name, columns: [{ header: "No", accessor: (r: Record<string, unknown>) => r.n as number, type: "integer" as const }], rows: [{ n: 1 }] });
    const config = { filename: "Madar-Recipes", sheets: [sheet("Recipes"), sheet("Ingredient lines")] };
    setExportFormat("pdf");
    try {
      await exportFile(config, { sheet: 1 });
      expect(render.mock.calls.at(-1)?.[0].sheets.map((s) => s.title)).toEqual(["Ingredient lines"]);
      expect(downloadBlob.mock.calls.at(-1)?.[1]).toMatch(/^Madar-Recipes-Ingredient-lines-\d{4}-\d{2}-\d{2}\.pdf$/);
      await exportFile(config, { sheet: 0 });
      expect(render.mock.calls.at(-1)?.[0].sheets.map((s) => s.title)).toEqual(["Recipes"]);
      expect(downloadBlob.mock.calls.at(-1)?.[1]).toMatch(/^Madar-Recipes-\d{4}-\d{2}-\d{2}\.pdf$/);
      // No pick: the whole workbook.
      await exportFile(config);
      expect(render.mock.calls.at(-1)?.[0].sheets).toHaveLength(2);
    } finally {
      setExportFormat("xlsx");
      render.mockRestore();
    }
  });

  it("picks the one sheet a PDF or CSV is", async () => {
    const { pickSheet } = await import("@/lib/excel");
    const sheet = (name: string) => ({ name, title: name, columns: [], rows: [] });
    const tables = { kind: "blocks" as const, name: "Recipes", title: "Recipes", widths: [], groups: [] };
    const config = { filename: "f", sheets: [sheet("a"), sheet("b c/d")] };
    // A PDF unpicked is the whole workbook.
    expect(pickSheet(config, {}, "pdf")).toBe(config);
    expect(pickSheet(config, { sheet: 1 }, "pdf")).toMatchObject({ filename: "f-b-cd", sheets: [{ name: "b c/d" }] });
    // A pick past the end is the last sheet, never nothing.
    expect(pickSheet(config, { sheet: 9 }, "csv").sheets[0].name).toBe("b c/d");
    // A CSV is never a guess among several sheets…
    expect(() => pickSheet(config, {}, "csv")).toThrow(/one flat sheet/);
    // …but a workbook's one flat sheet needs no pick, and a sheet of tables has no CSV.
    expect(pickSheet({ filename: "r", sheets: [tables, sheet("Lines")] }, {}, "csv")).toMatchObject({ filename: "r-Lines", sheets: [{ name: "Lines" }] });
    expect(() => pickSheet({ filename: "r", sheets: [tables, sheet("Lines")] }, { sheet: 0 }, "csv")).toThrow(/sheet of tables/);
    expect(pickSheet({ filename: "one", sheets: [sheet("x")] }, {}, "csv").filename).toBe("one");
  });

  it("a CSV of a workbook: the picked sheet, its own name, the shop's values", async () => {
    setExportFormat("csv");
    try {
      const lines = {
        name: "Ingredient lines",
        title: "Ingredient lines",
        columns: [
          { header: "Item", accessor: (r: Record<string, unknown>) => r.item as string, type: "text" as const },
          { header: "Line cost", accessor: (r: Record<string, unknown>) => r.cost as number, type: "money" as const },
        ],
        rows: [{ item: "Latte", cost: 1620 }],
      };
      await exportFile({ filename: "Madar-Recipes", sheets: [{ kind: "blocks", name: "Recipes", title: "Recipes", widths: [], groups: [] }, lines] }, { sheet: 1 });
      const [blob, name] = downloadBlob.mock.calls.at(-1)!;
      expect(name).toMatch(/^Madar-Recipes-Ingredient-lines-\d{4}-\d{2}-\d{2}\.csv$/);
      // A byte-order mark first (Excel reads Arabic right), then the data.
      const bytes = new Uint8Array(await (blob as Blob).arrayBuffer());
      expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
      expect(new TextDecoder().decode(bytes)).toBe("Item,Line cost\r\nLatte,16.20\r\n");
    } finally {
      setExportFormat("xlsx");
    }
  });
});

/**
 * A money stat is in PIASTRES, like a money column (sweep WEB-3). Its one
 * caller, the legal reports' "Total amount", passes `total_amount_minor`; the
 * stat read it as pounds, so the headline figure printed 100x the truth beside
 * an Amount column that summed correctly.
 */
describe("a money stat", () => {
  afterEach(() => downloadBlob.mockClear());

  it("is piastres, in the workbook and in the PDF, the same as a money column", async () => {
    const sheet = {
      name: "Refunds",
      title: "Refunds",
      stats: [{ label: "Total amount", value: 123450, type: "money" as const }],
      totals: true,
      columns: [{ header: "Amount", accessor: (r: Record<string, unknown>) => r.n as number, type: "money" as const, total: true }],
      rows: [{ n: 100000 }, { n: 23450 }],
    };
    await exportFile({ filename: "refunds", sheets: [sheet] });
    const blob = downloadBlob.mock.calls.at(-1)?.[0] as Blob;
    const mod = await import("exceljs");
    const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    const ws = wb.getWorksheet("Refunds")!;
    expect(ws.getCell("A5").value).toBe(1234.5);

    const { toPrintDoc } = await import("@/lib/excel");
    const [printed] = toPrintDoc({ filename: "refunds", sheets: [sheet] }).sheets;
    expect(printed.stats?.[0]?.value).toMatch(/1,234\.50/);
  });
});
