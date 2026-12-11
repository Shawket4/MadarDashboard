/**
 * A page that POLLS never lets one failed poll replace what it is showing.
 *
 * In TanStack Query v5 a failed background refetch sets `isError` (status
 * "error") and keeps `data`. The order-tracking page and the table page polled
 * every 15–20 s and branched `if (isError || !data) → "not found"`, so one
 * dropped poll on mobile data told a customer their order was gone, or swapped
 * a table's menu (and an open customizer) for "We can't find that table"
 * (sweep WEB-5). The not-found screen belongs to "no data", not "an error".
 *
 * 1. pins the TanStack behaviour this rests on;
 * 2. walks src for files that poll (`refetchInterval`) and refuses `isError ||`
 *    there: in a polling file the error must be read with the data
 *    (`isError && !data`, `isLoadingError`, or just `!data`).
 */
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");
const SKIP = /(^|\/)(node_modules|generated|wasm|mock)(\/|$)|\.test\.tsx?$|^src\/test\//;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (SKIP.test(relative(ROOT, p))) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

describe("a failed poll", () => {
  it("TanStack keeps the data and sets isError (so isError alone is not 'gone')", async () => {
    let calls = 0;
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    // Read in render, as a page does (TanStack re-renders for the fields read).
    const { result } = renderHook(
      () => {
        const q = useQuery({
          queryKey: ["poll"],
          queryFn: async () => {
            calls += 1;
            if (calls > 1) throw new Error("offline");
            return { id: "order-1" };
          },
        });
        return { data: q.data, isError: q.isError, isLoadingError: q.isLoadingError, refetch: q.refetch };
      },
      { wrapper },
    );
    await waitFor(() => expect(result.current.data).toEqual({ id: "order-1" }));
    await act(async () => {
      await result.current.refetch();
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toEqual({ id: "order-1" });
    expect(result.current.isLoadingError).toBe(false);
  });

  it("no polling file lets `isError ||` decide what is shown", () => {
    const hits = walk(join(ROOT, "src"))
      .map((p) => ({ file: relative(ROOT, p), src: readFileSync(p, "utf8") }))
      .filter((f) => /\brefetchInterval\b/.test(f.src))
      .flatMap((f) =>
        f.src
          .split("\n")
          .map((line, i) => ({ line, i }))
          .filter(({ line }) => /\bisError\s*\|\|/.test(line))
          .map(({ line, i }) => `${f.file}:${i + 1}  ${line.trim()}`),
      );
    expect(hits).toEqual([]);
  });
});
