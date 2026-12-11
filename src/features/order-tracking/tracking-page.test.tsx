/**
 * The tracking page's step times read on the shop's clock, not the guest's
 * phone's (a visitor's phone on home time, a phone left on UTC): the order's
 * branch's zone (`DeliveryTracking.timezone`), else Madar's (`APP_TZ`) from a
 * backend that does not send it yet.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeliveryTracking } from "@/data/api/generated/models/deliveryTracking";

const base: DeliveryTracking = {
  id: "d1", org_id: "o1", branch_name: "Zamalek", channel: "outside", customer_name: "Mona", status: "preparing",
  address_line: "12 Nile St", created_at: "2026-11-05T06:00:00Z", confirmed_at: "2026-11-05T06:05:00Z",
  preparing_at: "2026-11-05T06:12:00Z", delivery_fee: 0, discount_amount: 0, estimated_prep_minutes: 20,
  subtotal: 10000, tax_amount: 0, tax_inclusive: true, tax_rate_applied: 0, total: 10000, timezone: "Asia/Dubai",
};
let order: Partial<DeliveryTracking> | undefined = base;
let pollFailed = false;

vi.mock("@/data/api/generated/api", () => ({
  useTrackDeliveryOrder: () => ({ data: order, isLoading: false, isError: pollFailed }),
  usePublicOrgBrand: () => ({ data: undefined, isLoading: false, isError: false }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: unknown }) => <a>{children as never}</a>,
}));

const i18n = (await import("@/i18n")).default;
const { OrderTrackingPage } = await import("./tracking-page");

beforeEach(async () => {
  await i18n.changeLanguage("en");
  order = base;
  pollFailed = false;
  vi.stubEnv("TZ", "America/New_York"); // the guest's phone
});
afterEach(() => vi.unstubAllEnvs());

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <OrderTrackingPage id="d1" />
    </QueryClientProvider>,
  );

describe("OrderTrackingPage times", () => {
  it("reads each step's time on the order's branch's clock, not the phone's", () => {
    mount();
    // 06:00Z is 10:00 in Dubai (+04:00); New York would say 01:00.
    expect(screen.getByText("10:00 AM")).toBeInTheDocument();
    expect(screen.getByText("10:05 AM")).toBeInTheDocument();
    expect(screen.getByText("10:12 AM")).toBeInTheDocument();
  });

  it("reads them on Madar's default clock from a backend that sends no zone yet", () => {
    const { timezone: _, ...old } = base;
    order = old;
    mount();
    // 06:00Z is 08:00 in Cairo (+02:00 in November).
    expect(screen.getByText("08:00 AM")).toBeInTheDocument();
    expect(screen.getByText("08:12 AM")).toBeInTheDocument();
  });
});

/**
 * The page polls every 15 s. In TanStack Query v5 a failed BACKGROUND refetch
 * sets `isError` and keeps `data` (src/lib/polling-errors.test.ts pins that),
 * so one dropped poll on mobile data must not swap a live order for "Order not
 * found" (sweep WEB-5).
 */
describe("OrderTrackingPage when one poll fails", () => {
  it("keeps showing the order it has", () => {
    pollFailed = true;
    mount();
    expect(screen.queryByText("Order not found")).toBeNull();
    expect(screen.getByText("10:00 AM")).toBeInTheDocument();
  });

  it("says not found only when there is no order to show", () => {
    pollFailed = true;
    order = undefined;
    mount();
    expect(screen.getByText("Order not found")).toBeInTheDocument();
  });
});
