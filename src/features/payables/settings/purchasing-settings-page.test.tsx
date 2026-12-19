import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Capability } from "@/generated/capabilities";

let held: Capability[] = [];
const put = vi.fn(async () => ({}));
const settings = { po_approve_over: null, bill_control: "received", bill_price_tolerance_bp: 250, bill_match_blocks: false };
vi.mock("@/data/api/generated/api", () => ({
  useGetPurchasingSettings: () => ({ data: settings, isLoading: false, isError: false }),
  putPurchasingSettings: (...a: unknown[]) => put(...(a as [])),
  getGetPurchasingSettingsQueryKey: (o: string) => [`/purchasing/orgs/${o}/settings`],
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { PurchasingSettingsPage } = await import("./purchasing-settings-page");

const renderPage = () => render(<QueryClientProvider client={new QueryClient()}><PurchasingSettingsPage /></QueryClientProvider>);

describe("Settings > Purchasing", () => {
  beforeEach(() => { put.mockClear(); held = ["org.settings.edit" as Capability]; });

  it("shows the stored bp as a percent and saves a typed percent as bp", async () => {
    renderPage();
    const tol = screen.getByLabelText("Price tolerance on bills") as HTMLInputElement;
    expect(tol.value).toBe("2.5");
    await userEvent.clear(tol);
    await userEvent.type(tol, "3.25");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(put).toHaveBeenCalled());
    expect(put).toHaveBeenCalledWith("org-1", { po_approve_over: null, bill_control: "received", bill_price_tolerance_bp: 325, bill_match_blocks: false });
  });

  it("is read-only without org.settings.edit", () => {
    held = [];
    renderPage();
    expect(screen.getByLabelText("Price tolerance on bills")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });
});
