/**
 * The page a receipt's tracking QR opens. It shows the order's step and what
 * was ordered, on the shop's clock; and because the QR prints on a sale rung
 * offline too, an order the server does not have YET is "on its way", not
 * "not found", and the page keeps asking.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { FlowTrack } from "@/data/api/generated/models";

const base: FlowTrack = {
  shop_name: "Drops",
  branch_name: "Zamalek",
  order_number: 41,
  order_ref: "A-41",
  timezone: "Asia/Dubai",
  now: "2026-11-05T06:20:00Z",
  units: [
    {
      kind: "counter",
      step: "ready",
      started_at: "2026-11-05T06:00:00Z",
      ready_at: "2026-11-05T06:12:00Z",
      items: [{ name: "Latte", quantity: 2, size_label: "M" }],
    },
  ],
};
let track: FlowTrack | undefined = base;
let lastOptions: { query?: { refetchInterval?: unknown; retry?: unknown } } | undefined;

vi.mock("@/data/api/generated/api", () => ({
  useOrderFlowTrack: (_token: string, opts?: typeof lastOptions) => {
    lastOptions = opts;
    return { data: track, isLoading: false, isError: !track };
  },
  usePublicOrgBrand: () => ({ data: undefined, isLoading: false, isError: false }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: unknown }) => <a>{children as never}</a>,
}));

const i18n = (await import("@/i18n")).default;
const { FlowTrackingPage } = await import("./flow-tracking-page");

beforeEach(async () => {
  await i18n.changeLanguage("en");
  track = base;
  vi.stubEnv("TZ", "America/New_York"); // the customer's phone
});
afterEach(() => vi.unstubAllEnvs());

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FlowTrackingPage token="t1" />
    </QueryClientProvider>,
  );
/** What the page's poll does for a given answer. */
const interval = (data: FlowTrack | undefined) =>
  (lastOptions!.query!.refetchInterval as (q: { state: { data: unknown } }) => number | false)({ state: { data } });

describe("FlowTrackingPage", () => {
  it("says the order is ready, names the shop and the number, and lists what was ordered", () => {
    mount();
    expect(screen.getByRole("heading", { name: "Your order is ready" })).toBeInTheDocument();
    expect(screen.getByText("Drops · Zamalek")).toBeInTheDocument();
    expect(screen.getByText("#41")).toBeInTheDocument();
    expect(screen.getByText("Latte")).toBeInTheDocument();
    expect(screen.getByText("×2")).toBeInTheDocument();
  });

  it("reads each step's time on the shop's clock, not the phone's", () => {
    mount();
    // 06:00Z is 10:00 in Dubai (+04:00); New York would say 01:00.
    expect(screen.getByText("10:00 AM")).toBeInTheDocument();
    expect(screen.getByText("10:12 AM")).toBeInTheDocument();
  });

  it("an order the server does not have yet (a sale rung offline) is on its way, and the page keeps asking", () => {
    track = undefined;
    mount();
    expect(screen.getByRole("heading", { name: "Your order is on its way to us" })).toBeInTheDocument();
    expect(screen.queryByText(/not found/i)).toBeNull();
    expect(interval(undefined)).toBe(15_000);
    expect(lastOptions?.query?.retry).toBe(false);
  });

  it("keeps asking while anything waits, and stops once every unit is done", () => {
    mount();
    expect(interval(base)).toBe(15_000);
    const done: FlowTrack = { ...base, units: [{ ...base.units[0], step: "handed_over", done_at: "2026-11-05T06:15:00Z" }] };
    expect(interval(done)).toBe(false);
  });

  it("a bill shows each round; a cancelled one says so", () => {
    track = {
      ...base,
      order_number: undefined,
      order_ref: "T-7",
      units: [
        { kind: "round", step: "handed_over", round_number: 1, started_at: "2026-11-05T06:00:00Z", done_at: "2026-11-05T06:10:00Z", items: [] },
        { kind: "round", step: "cancelled", round_number: 2, started_at: "2026-11-05T06:05:00Z", items: [] },
      ],
    };
    mount();
    expect(screen.getByText("Round 1")).toBeInTheDocument();
    expect(screen.getByText("Round 2")).toBeInTheDocument();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Your order was handed over" })).toBeInTheDocument();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount();
    expect(screen.getByRole("heading", { name: "طلبك جاهز" })).toBeInTheDocument();
    expect(screen.getByText("قيد التحضير")).toBeInTheDocument();
  });
});
