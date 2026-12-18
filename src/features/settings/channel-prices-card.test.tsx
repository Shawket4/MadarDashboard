/**
 * Settings › Charge channel prices online (Release C.1, D7): off by default,
 * a flip saves at once and sends only `charge_channel_prices`, and anyone
 * without org.settings.edit sees it disabled. The Arabic words are there.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { Org } from "@/data/api/generated/models";

const updateOrg = vi.fn(async (_id: string, body: Record<string, unknown>) => ({ id: "org-1", ...body }));

let held: string[] = ["org.settings.read", "org.settings.edit"];
let orgData: Record<string, unknown> | undefined = { id: "org-1", charge_channel_prices: false };
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      real.authzFrom({
        user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [],
        capabilities: held as never, ask_manager: [], limits: {},
      }),
  };
});
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/api/generated/api", () => ({
  useGetOrg: () => ({ data: orgData }),
  getGetOrgQueryKey: (id: string) => [`/orgs/${id}`],
  updateOrg: (id: string, body: Record<string, unknown>) => updateOrg(id, body),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ChannelPricesCard, ChannelPricesSection } = await import("./channel-prices-card");

const renderCard = (org: Record<string, unknown>, canEdit = true) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ChannelPricesCard orgId="org-1" org={org as unknown as Org} canEdit={canEdit} />
    </QueryClientProvider>,
  );

const sw = () => screen.getByRole("switch", { name: "Charge channel prices online" });

beforeEach(async () => {
  await i18n.changeLanguage("en");
  updateOrg.mockClear();
  held = ["org.settings.read", "org.settings.edit"];
  orgData = { id: "org-1", charge_channel_prices: false };
});

describe("Charge channel prices online", () => {
  it("is off by default, also for an organisation from before the setting", () => {
    renderCard({ id: "org-1" });
    expect(sw()).not.toBeChecked();
    expect(screen.getByText(/The till is never affected/)).toBeInTheDocument();
  });

  it("shows it on when the organisation has it on", () => {
    renderCard({ id: "org-1", charge_channel_prices: true });
    expect(sw()).toBeChecked();
  });

  it("a flip sends only charge_channel_prices", async () => {
    const user = userEvent.setup();
    renderCard({ id: "org-1", name: "Madar Coffee", charge_channel_prices: false });
    await user.click(sw());
    await waitFor(() => expect(updateOrg).toHaveBeenCalledWith("org-1", { charge_channel_prices: true }));
    expect(updateOrg).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Saved"));
  });

  it("a refused save says why", async () => {
    updateOrg.mockRejectedValueOnce(Object.assign(new Error("nope"), { response: { status: 403, data: { error: "FORBIDDEN", message: "Not allowed" } } }));
    const user = userEvent.setup();
    renderCard({ id: "org-1" });
    await user.click(sw());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("is disabled without org.settings.edit and sends nothing", async () => {
    const user = userEvent.setup();
    renderCard({ id: "org-1", charge_channel_prices: true }, false);
    expect(sw()).toBeDisabled();
    await user.click(sw());
    expect(updateOrg).not.toHaveBeenCalled();
  });

  it("has its Arabic label", async () => {
    await i18n.changeLanguage("ar");
    renderCard({ id: "org-1" });
    expect(screen.getByRole("switch", { name: "تحصيل أسعار القنوات أونلاين" })).toBeInTheDocument();
  });

  it("the section (Delivery page) loads the org and flips it", async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ChannelPricesSection />
      </QueryClientProvider>,
    );
    await user.click(sw());
    await waitFor(() => expect(updateOrg).toHaveBeenCalledWith("org-1", { charge_channel_prices: true }));
  });

  it("the section is read-only for a reader and absent without org.settings.read", () => {
    held = ["org.settings.read"];
    const { unmount } = render(
      <QueryClientProvider client={new QueryClient()}>
        <ChannelPricesSection />
      </QueryClientProvider>,
    );
    expect(sw()).toBeDisabled();
    unmount();
    held = [];
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ChannelPricesSection />
      </QueryClientProvider>,
    );
    expect(screen.queryByRole("switch")).toBeNull();
  });
});
