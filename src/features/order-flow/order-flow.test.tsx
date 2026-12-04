/**
 * The order flow on the dashboard: the live view (who gets it, what each state
 * shows, late in words), the steps on an order's detail, and the speed
 * report's figures as the server sent them.
 */
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { FlowLive, FlowOrderSteps, FlowSpeedReport, FlowUnit } from "@/data/api/generated/models";

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import("@/test/url-search-mock")).routerMock(),
}));

globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let held: string[] = [];
let branchId: string | null = "b1";
let live: { data?: FlowLive; isLoading: boolean; error: unknown; refetch: () => void };
let steps: FlowOrderSteps | undefined;
let speed: FlowSpeedReport | undefined;
const liveCalls: { params: unknown; enabled?: boolean; refetchInterval?: number }[] = [];
const speedCalls: { params: unknown; enabled?: boolean }[] = [];

vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held as never, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/data/scope/use-scope", () => ({
  useScope: () => ({
    branchId,
    scopeBranchId: branchId ?? "00000000-0000-0000-0000-000000000000",
    from: "2026-09-01T00:00:00Z",
    to: "2026-09-30T00:00:00Z",
  }),
}));
vi.mock("@/data/api/generated/api", () => ({
  useOrderFlowLive: (params: unknown, opts?: { query?: { enabled?: boolean; refetchInterval?: number } }) => {
    liveCalls.push({ params, enabled: opts?.query?.enabled, refetchInterval: opts?.query?.refetchInterval });
    return live;
  },
  useOrderFlowOrderSteps: () => ({ data: steps }),
  useOrderFlowSpeedReport: (params: unknown, opts?: { query?: { enabled?: boolean } }) => {
    speedCalls.push({ params, enabled: opts?.query?.enabled });
    return { data: speed, isLoading: false, error: null, refetch: vi.fn() };
  },
}));

const i18n = (await import("@/i18n")).default;
const { OrderFlowPage } = await import("./order-flow-page");
const { OrderFlowSteps } = await import("./order-flow-steps");
const { OrderFlowSpeedReportPage } = await import("./speed-report-page");

const unit = (over: Partial<FlowUnit>): FlowUnit => ({
  id: "u1",
  branch_id: "b1",
  kind: "counter",
  step: "preparing",
  started_at: "2026-09-10T10:00:00Z",
  updated_at: "2026-09-10T10:00:00Z",
  on_the_way: false,
  late: false,
  ...over,
});
const loaded = (data: FlowLive) => ({ data, isLoading: false, error: null, refetch: vi.fn() });
const liveOf = (units: FlowUnit[], over: Partial<FlowLive> = {}): FlowLive => ({
  branch_id: "b1",
  enabled: true,
  receipt_qr: false,
  late_after_minutes: 10,
  now: "2026-09-10T10:12:30Z",
  units,
  ...over,
});
const rowOf = (text: string) => screen.getAllByRole("row").find((r) => within(r).queryByText(text))!;

beforeEach(async () => {
  await i18n.changeLanguage("en");
  held = ["orders.read", "reports.read"];
  branchId = "b1";
  liveCalls.length = 0;
  speedCalls.length = 0;
  steps = undefined;
  speed = undefined;
  live = loaded(liveOf([]));
});

describe("Orders in progress", () => {
  it("asks for the branch in scope, on a short beat", () => {
    render(<OrderFlowPage />);
    expect(liveCalls.at(-1)).toEqual({ params: { branch_id: "b1" }, enabled: true, refetchInterval: 15_000 });
  });

  it("without orders.read it is restricted and nothing is asked", () => {
    held = [];
    render(<OrderFlowPage />);
    expect(liveCalls.at(-1)?.enabled).toBe(false);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("with no branch picked it says to pick one, and asks nothing", () => {
    branchId = null;
    render(<OrderFlowPage />);
    expect(screen.getByText("Select a branch in the top bar to see its orders in progress")).toBeInTheDocument();
    expect(liveCalls.at(-1)?.enabled).toBe(false);
  });

  it("says so when the branch's switch is off", () => {
    live = loaded(liveOf([], { enabled: false }));
    render(<OrderFlowPage />);
    expect(screen.getByText("Order tracking is off at this branch")).toBeInTheDocument();
  });

  it("lists each unit by what it is, its step and its wait against the server's clock", () => {
    live = loaded(
      liveOf([
        unit({ id: "a", order_number: 41, customer_name: "Sara", late: true }),
        unit({ id: "b", kind: "round", step: "ready", table_label: "T5", round_number: 2, started_at: "2026-09-10T10:08:00Z" }),
        unit({ id: "c", kind: "online", step: "ready", on_the_way: true, order_ref: "D-9", started_at: "2026-09-10T10:11:00Z" }),
      ]),
    );
    render(<OrderFlowPage />);
    expect(screen.getByText("3 waiting, 1 late (late after 10 min)")).toBeInTheDocument();
    const late = rowOf("#41");
    expect(within(late).getByText("Sara")).toBeInTheDocument();
    expect(within(late).getByText("Preparing · Late")).toBeInTheDocument();
    expect(within(late).getByText("12 min")).toBeInTheDocument();
    const round = rowOf("T5 · Round 2");
    expect(within(round).getByText("Dine-in")).toBeInTheDocument();
    expect(within(round).getByText("Ready")).toBeInTheDocument();
    expect(within(round).getByText("4 min")).toBeInTheDocument();
    expect(within(rowOf("D-9")).getByText("On the way")).toBeInTheDocument();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    live = loaded(liveOf([unit({ order_number: 7, late: true })]));
    render(<OrderFlowPage />);
    expect(screen.getByText("الطلبات قيد التنفيذ")).toBeInTheDocument();
    expect(screen.getByText("قيد التحضير · متأخر")).toBeInTheDocument();
  });
});

describe("An order's steps", () => {
  it("shows nothing for a sale that was never tracked", () => {
    const { container } = render(<OrderFlowSteps orderId="o1" enabled />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists what moved it, who and from where, and marks an event that changed nothing", () => {
    steps = {
      order_id: "o1",
      units: [
        {
          unit: unit({ step: "handed_over", done_at: "2026-09-10T10:05:00Z", done_by_name: "Badr" }),
          history: [
            { id: "e1", action: "ready", at: "2026-09-10T10:03:00Z", source: "kitchen", applied: true, step: "ready", by_name: "Chef" },
            { id: "e2", action: "hand_over", at: "2026-09-10T10:05:00Z", source: "till", applied: true, step: "handed_over", by_name: "Badr" },
            { id: "e3", action: "hand_over", at: "2026-09-10T10:06:00Z", source: "till", applied: false, step: "handed_over", by_name: "Mona" },
          ],
        },
      ],
    };
    render(<OrderFlowSteps orderId="o1" enabled />);
    expect(screen.getByText("Order flow")).toBeInTheDocument();
    expect(screen.getByText("Paid")).toBeInTheDocument();
    expect(screen.getByText("Marked ready")).toBeInTheDocument();
    expect(screen.getByText(/Chef · Kitchen/)).toBeInTheDocument();
    expect(screen.getByText(/Badr · Till/)).toBeInTheDocument();
    expect(screen.getByText("Handed over (no effect)")).toBeInTheDocument();
  });
});

describe("Order speed", () => {
  const figures = { handed_over: 3, avg_seconds: 360, median_seconds: 240, p90_seconds: 720, avg_ready_seconds: null, late: 1, closed_at_till_close: 1, open: 0 };

  it("asks in branch-local days, and shows the server's figures as sent", () => {
    speed = {
      total: figures,
      by_branch: [{ key: "b1", name: "Zamalek", figures }],
      by_hour: [{ hour: 9, figures }],
      by_person: [{ key: "u1", name: "Badr", figures: { ...figures, handed_over: 2, avg_seconds: 180 } }],
      by_kind: [{ kind: "counter", figures }],
    };
    render(<OrderFlowSpeedReportPage />);
    expect(speedCalls.at(-1)).toEqual({ params: { from: "2026-09-01", to: "2026-09-30", branch_id: "b1" }, enabled: true });
    const branch = rowOf("Zamalek");
    expect(within(branch).getByText("6 min 00 s")).toBeInTheDocument();
    expect(within(branch).getByText("4 min 00 s")).toBeInTheDocument();
    expect(within(branch).getByText("12 min 00 s")).toBeInTheDocument();
    expect(within(rowOf("Badr")).getByText("3 min 00 s")).toBeInTheDocument();
    expect(rowOf("09:00")).toBeTruthy();
    expect(rowOf("Counter")).toBeTruthy();
  });

  it("every branch the person may read when none is picked; restricted without reports.read", () => {
    branchId = null;
    const { unmount } = render(<OrderFlowSpeedReportPage />);
    expect(speedCalls.at(-1)?.params).toEqual({ from: "2026-09-01", to: "2026-09-30" });
    unmount();
    held = ["orders.read"];
    render(<OrderFlowSpeedReportPage />);
    expect(speedCalls.at(-1)?.enabled).toBe(false);
  });

  it("says when nothing was tracked in the period", () => {
    const none = { ...figures, handed_over: 0, avg_seconds: null, median_seconds: null, p90_seconds: null, late: 0, closed_at_till_close: 0 };
    speed = { total: none, by_branch: [], by_hour: [], by_person: [], by_kind: [] };
    render(<OrderFlowSpeedReportPage />);
    expect(screen.getByText("No tracked orders in this period")).toBeInTheDocument();
  });
});
