/**
 * The address search on the delivery map. When the geocoder cannot be reached
 * (offline, or the page's policy refusing the request), the customer is told
 * to set the pin by hand instead of watching an empty list (sweep WEB-6).
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { MapSearch } = await import("./delivery-map");

afterEach(() => vi.unstubAllGlobals());

describe("MapSearch", () => {
  it("says the search is unavailable when the geocoder cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    render(<MapSearch onPick={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText("Search for your area or address…"), "Tahrir Square");
    expect(
      await screen.findByText("Address search isn’t available right now. Tap the map or drag the pin instead.", {}, { timeout: 2000 }),
    ).toBeInTheDocument();
  });

  it("lists what the geocoder found", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => [{ display_name: "Tahrir Square, Cairo", lat: "30.04", lon: "31.23" }] }),
    );
    render(<MapSearch onPick={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText("Search for your area or address…"), "Tahrir");
    expect(await screen.findByText("Tahrir Square, Cairo", {}, { timeout: 2000 })).toBeInTheDocument();
  });
});
