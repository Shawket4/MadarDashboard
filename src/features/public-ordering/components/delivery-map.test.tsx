/**
 * The address search on the delivery map goes through the server (`GET /public/geocode`, sweep WEB-F2).
 * When it cannot answer (offline, 503 GEOCODE_UNAVAILABLE), the customer is told to set the pin by hand
 * instead of watching an empty list (sweep WEB-6).
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const publicGeocode = vi.fn();
vi.mock("@/data/api/generated/api", () => ({ publicGeocode: (...a: unknown[]) => publicGeocode(...a) }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { MapSearch } = await import("./delivery-map");

// A block body: a function `beforeEach` returns is run as the test's cleanup, and the mock returned
// here was then called after the test (a rejected search failed the 503 test).
beforeEach(() => {
  publicGeocode.mockReset();
});

describe("MapSearch", () => {
  it("says the search is unavailable when the server cannot answer", async () => {
    publicGeocode.mockRejectedValue(Object.assign(new Error("503"), { code: "GEOCODE_UNAVAILABLE" }));
    render(<MapSearch onPick={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText("Search for your area or address…"), "Tahrir Square");
    expect(
      await screen.findByText("Address search isn’t available right now. Tap the map or drag the pin instead.", {}, { timeout: 2000 }),
    ).toBeInTheDocument();
  });

  it("lists what the server found, asking in the page's language", async () => {
    publicGeocode.mockResolvedValue([{ label: "Tahrir Square, Cairo", lat: 30.04, lng: 31.23 }]);
    render(<MapSearch onPick={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText("Search for your area or address…"), "Tahrir");
    expect(await screen.findByText("Tahrir Square, Cairo", {}, { timeout: 2000 })).toBeInTheDocument();
    expect(publicGeocode.mock.calls[0][0]).toEqual({ q: "Tahrir", lang: "en" });
  });

  it("drops a place without a readable position and puts the pin on a pick", async () => {
    publicGeocode.mockResolvedValue([
      { label: "Nowhere", lat: "x", lng: 31 },
      { label: "Zamalek, Cairo", lat: 30.06, lng: 31.22 },
    ]);
    const onPick = vi.fn();
    render(<MapSearch onPick={onPick} />);
    await userEvent.type(screen.getByPlaceholderText("Search for your area or address…"), "Zamalek");
    await userEvent.click(await screen.findByText("Zamalek, Cairo", {}, { timeout: 2000 }));
    expect(screen.queryByText("Nowhere")).not.toBeInTheDocument();
    expect(onPick).toHaveBeenCalledWith({ lat: 30.06, lng: 31.22 });
  });

  it("never reaches for the geocoder from the browser", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    publicGeocode.mockResolvedValue([]);
    render(<MapSearch onPick={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText("Search for your area or address…"), "Tahrir");
    await waitFor(() => expect(publicGeocode).toHaveBeenCalled(), { timeout: 2000 });
    // The search has settled (the spinner is gone, the clear button is back) before the test ends.
    await screen.findByRole("button", { name: "Clear" });
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
