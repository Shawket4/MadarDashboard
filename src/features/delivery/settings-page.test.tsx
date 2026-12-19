/**
 * The branch delivery settings PUT upserts every column, and the server reads
 * an absent `auto_reject_minutes` as "never auto-reject". The web form neither
 * shows nor forwarded it, so changing the pickup fee here switched the branch's
 * auto-reject sweep off (sweep CUST-D6). The form now sends back the value it read.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const putBranchSettings = vi.fn().mockResolvedValue({});
const stored = {
  branch_id: "b-1", in_mall_enabled: true, outside_enabled: false, umbrella_enabled: false, pickup_enabled: true,
  in_mall_fee: 1000, umbrella_fee: 0, pickup_fee: 500, prep_time_minutes: 15, max_road_distance_meters: null,
  in_mall_discount_id: null, outside_discount_id: null, umbrella_discount_id: null, pickup_discount_id: null,
  otp_required: true, in_mall_require_location: true, auto_reject_minutes: 15,
};

let current: Record<string, unknown> = stored;
let discounts: unknown[] = [];

vi.mock("@/data/api/generated/api", () => ({
  putBranchSettings: (...a: unknown[]) => putBranchSettings(...a),
  useGetBranchSettings: () => ({ data: current, isLoading: false, isError: false }),
  useListDiscounts: () => ({ data: discounts }),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: "b-1" }) }));
vi.mock("./util", () => ({ invalidateBranchSettings: vi.fn() }));
vi.mock("@/features/settings/channel-prices-card", () => ({ ChannelPricesSection: () => <div data-testid="channel-prices" /> }));
vi.mock("@/features/settings/pane-header", () => ({ PaneHeader: () => null }));
vi.mock("@/components/app/time-picker", () => ({ TimePicker: (_: { children?: ReactNode }) => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { DeliverySettingsPage } = await import("./settings-page");

describe("DeliverySettingsPage save", () => {
  it("keeps the branch's auto-reject minutes it did not show", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DeliverySettingsPage />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Save" }));
    await waitFor(() => expect(putBranchSettings).toHaveBeenCalled());
    expect(putBranchSettings.mock.calls[0][0]).toMatchObject({ branch_id: "b-1", auto_reject_minutes: 15 });
  });
});

describe("DeliverySettingsPage channel prices", () => {
  it("shows the org-level channel prices card above the branch card", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DeliverySettingsPage />
      </QueryClientProvider>,
    );
    expect(await screen.findByTestId("channel-prices")).toBeInTheDocument();
  });
});

describe("DeliverySettingsPage discount picker", () => {
  it("names a 12.5% discount as 12.5%, from the stored rate (sweep WEB-U12)", async () => {
    // `value` is the legacy integer spelling (13); `value_rate` is what is stored.
    discounts = [{ id: "d-1", org_id: "org-1", name: "Lunch", dtype: "percentage", value: 13, value_rate: 0.125, is_active: true }];
    current = { ...stored, in_mall_discount_id: "d-1" };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DeliverySettingsPage />
      </QueryClientProvider>,
    );
    expect((await screen.findAllByText("Lunch · 12.5%")).length).toBeGreaterThan(0);
    expect(screen.queryByText(/13%/)).toBeNull();
  });
});
