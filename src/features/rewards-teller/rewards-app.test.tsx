import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { env } from "@/data/config/env";

// The screens behind the frame have their own tests; here they only say which one is up.
vi.mock("./counter-screen", () => ({ CounterScreen: () => <p>counter</p> }));
vi.mock("./pin-screen", () => ({ PinScreen: () => <p>pin</p> }));

const i18n = (await import("@/i18n")).default;
const { RewardsApp } = await import("./rewards-app");
const { loadSession, saveSession, saveSetup } = await import("./session");

afterEach(async () => {
  // Unmount first: a language switch under a mounted tree re-renders it outside act.
  cleanup();
  await i18n.changeLanguage("en");
  vi.unstubAllGlobals();
  saveSession(null);
  saveSetup(null);
});

describe("the Rewards teller page's tab title", () => {
  it("follows the language: English, then Arabic", async () => {
    await i18n.changeLanguage("en");
    render(<RewardsApp />);
    await waitFor(() => expect(document.title).toBe("Rewards by Madar"));
    await act(async () => {
      await i18n.changeLanguage("ar");
    });
    await waitFor(() => expect(document.title).toBe("مكافآت من مدار"));
  });
});

describe("signing a teller out (sweep WEB-U4)", () => {
  it("ends the PIN session on the server with its bearer and no cookie, then forgets it here", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);
    saveSetup({ orgId: "o", branchId: "b", branchName: "Zamalek" });
    saveSession({ token: "pin-tok", name: "Mona" });
    render(<RewardsApp />);
    expect(screen.getByText("counter")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /device menu/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }));

    expect(fetch).toHaveBeenCalledWith(`${env.VITE_API_URL}/auth/session`, {
      method: "DELETE",
      headers: { Authorization: "Bearer pin-tok" },
      credentials: "omit",
      keepalive: true,
    });
    expect(await screen.findByText("pin")).toBeTruthy();
    expect(loadSession()).toBeNull();
  });
});
