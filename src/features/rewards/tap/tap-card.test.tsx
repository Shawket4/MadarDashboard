/**
 * Rewards › Programme › Join codes: the "Tap to identify" card.
 *
 * Its requests are the real generated ones, caught at the transport, so what
 * is pinned here is what goes on the wire: the card asks nothing without
 * `loyalty.tap.manage` or without a branch, "Every till" is an explicit
 * `device_id: null` (leaving it out means "no change"), every answer replaces
 * the cached settings (no refetch), and the two actions that kill a printed
 * tag ask first.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { Device, TapSettings, TapStand } from "@/data/api/generated/models";

Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};

const confirm = vi.fn();
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => confirm }));

let held: string[] = [];
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useCan: (c: string) => held.includes(c) };
});

const BRANCH = "b-1";
const stand = (over: Partial<TapStand> = {}): TapStand => ({
  id: "s-1",
  branch_id: BRANCH,
  name: "Counter",
  device_id: null,
  url: "https://loyalty.madar-pos.cloud/api/public/loyalty/tap/ABCDEFGHIJKL",
  created_at: "2026-12-01T10:00:00Z",
  ...over,
});
const device = (over: Partial<Device>): Device => ({
  id: "d-1",
  org_id: "o-1",
  branch_id: BRANCH,
  code: "T1",
  code_conflict: false,
  kind: "pos",
  label: "Front",
  first_seen_at: "2026-11-01T10:00:00Z",
  last_seen_at: "2026-12-01T10:00:00Z",
  ...over,
});

/** The server, as far as this card can tell. */
let settings: TapSettings;
let devices: Device[];
let refuse: AxiosError | null = null;
const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string | RegExp) =>
  calls.filter((c) => c.method === method && (typeof url === "string" ? c.url === url : url.test(c.url ?? "")));

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (method === "GET" && url === "/devices") return devices;
    if (method === "GET" && url === "/loyalty/taps/settings") return settings;
    if (method === "GET" && url.endsWith("/qr"))
      return { short_code: "ABCDEFGHIJKL", short_url: settings.stands[0].url, long_url: settings.stands[0].url, qr_data_url: "data:image/png;base64,AA==" };
    if (refuse) throw refuse;
    const id = /\/stands\/([^/]+)/.exec(url)?.[1];
    if (method === "PUT") {
      const { enabled } = config.data as { enabled: boolean };
      settings = { ...settings, enabled, stands: enabled && !settings.stands.length ? [stand()] : settings.stands };
    } else if (method === "POST" && url === "/loyalty/taps/stands") {
      const body = config.data as { name: string; device_id?: string | null };
      settings = { ...settings, stands: [...settings.stands, stand({ id: "s-new", name: body.name, device_id: body.device_id ?? null })] };
    } else if (method === "PATCH") {
      settings = { ...settings, stands: settings.stands.map((s) => (s.id === id ? { ...s, ...(config.data as Partial<TapStand>) } : s)) };
    } else if (method === "DELETE") {
      settings = { ...settings, stands: settings.stands.filter((s) => s.id !== id) };
    } else if (method === "POST" && url.endsWith("/new-url")) {
      settings = {
        ...settings,
        stands: settings.stands.map((s) => (s.id === id ? { ...s, url: "https://loyalty.madar-pos.cloud/api/public/loyalty/tap/MNOPQRSTUVWX" } : s)),
      };
    }
    return settings;
  },
}));

const i18n = (await import("@/i18n")).default;
const { TapCard } = await import("./tap-card");
const { useTapActions } = await import("./use-tap");
const { getGetLoyaltyTapSettingsQueryKey } = await import("@/data/api/generated/api");

const mount = (branchId: string | null = BRANCH) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TapCard branchId={branchId} />
    </QueryClientProvider>,
  );

const theSwitch = () => screen.findByRole("switch", { name: "Tap to identify" });

beforeEach(async () => {
  held = ["loyalty.tap.manage"];
  settings = { branch_id: BRANCH, enabled: true, stands: [stand()] };
  devices = [
    device({}),
    device({ id: "d-2", code: "T2", label: null }),
    device({ id: "d-3", code: "K1", kind: "kds", label: "Kitchen" }),
    device({ id: "d-4", code: "T9", label: "Old", retired_at: "2026-11-20T10:00:00Z" }),
  ];
  refuse = null;
  calls.length = 0;
  confirm.mockReset().mockResolvedValue(true);
  await i18n.changeLanguage("en");
});
afterEach(async () => {
  // Unmount first: a language switch under a mounted tree re-renders it outside act.
  cleanup();
  await i18n.changeLanguage("en");
});

describe("TapCard", () => {
  it("is not there, and asks nothing, without loyalty.tap.manage", () => {
    held = ["loyalty.read", "loyalty.use"];
    const { container } = mount();
    expect(container).toBeEmptyDOMElement();
    expect(calls).toHaveLength(0);
  });

  it("asks for a branch in All branches, and nothing else", () => {
    mount(null);
    expect(screen.getByText("Pick a branch in the header to set up its tap stands.")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("reads the branch's settings, and never a code until one is asked for", async () => {
    mount();
    expect(await theSwitch()).toBeChecked();
    expect(sent("GET", "/loyalty/taps/settings")[0].params).toEqual({ branch_id: BRANCH });
    expect(screen.getByText(settings.stands[0].url)).toBeInTheDocument();
    expect(sent("GET", /\/qr$/)).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Printable code" }));
    await waitFor(() => expect(sent("GET", "/loyalty/taps/stands/s-1/qr")).toHaveLength(1));
  });

  it("switching on shows the first stand, from the answer (no second read)", async () => {
    settings = { branch_id: BRANCH, enabled: false, stands: [] };
    mount();
    const sw = await theSwitch();
    expect(sw).not.toBeChecked();
    expect(screen.queryByLabelText("Stand name")).not.toBeInTheDocument();
    fireEvent.click(sw);
    expect(await screen.findByLabelText("Stand name")).toHaveValue("Counter");
    expect(sent("PUT", "/loyalty/taps/settings")[0].data).toEqual({ branch_id: BRANCH, enabled: true });
    expect(sent("GET", "/loyalty/taps/settings")).toHaveLength(1);
  });

  it("keeps the stands out of sight while it is off", async () => {
    settings = { branch_id: BRANCH, enabled: false, stands: [stand()] };
    mount();
    await theSwitch();
    expect(screen.queryByLabelText("Stand name")).not.toBeInTheDocument();
    expect(screen.queryByText(/NFC tag with any tag-writer app/)).not.toBeInTheDocument();
  });

  it("offers every till and the branch's live POS tills only", async () => {
    const user = userEvent.setup();
    mount();
    await user.click(await screen.findByRole("combobox", { name: "Till it rings" }));
    const options = (await screen.findAllByRole("option")).map((o) => o.textContent);
    expect(options).toEqual(["Every till", "T1 · Front", "T2"]);
    expect(sent("GET", "/devices")[0].params).toEqual({ branch_id: BRANCH });
  });

  it("sends the till's id for one till, and an explicit null for every till", async () => {
    const user = userEvent.setup();
    mount();
    await user.click(await screen.findByRole("combobox", { name: "Till it rings" }));
    await user.click(await screen.findByRole("option", { name: "T1 · Front" }));
    await waitFor(() => expect(sent("PATCH", "/loyalty/taps/stands/s-1")).toHaveLength(1));
    expect(sent("PATCH", "/loyalty/taps/stands/s-1")[0].data).toEqual({ device_id: "d-1" });
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Till it rings" })).toHaveTextContent("T1 · Front"));

    await user.click(screen.getByRole("combobox", { name: "Till it rings" }));
    await user.click(await screen.findByRole("option", { name: "Every till" }));
    await waitFor(() => expect(sent("PATCH", "/loyalty/taps/stands/s-1")).toHaveLength(2));
    const body = sent("PATCH", "/loyalty/taps/stands/s-1")[1].data as Record<string, unknown>;
    expect(Object.keys(body)).toEqual(["device_id"]);
    expect(body.device_id).toBeNull();
  });

  it("renames a stand, and refuses an empty name before asking the server", async () => {
    mount();
    const name = await screen.findByLabelText("Stand name");
    fireEvent.change(name, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Give the stand a name.")).toBeInTheDocument();
    expect(sent("PATCH", /stands/)).toHaveLength(0);
    fireEvent.change(name, { target: { value: " Terrace " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent("PATCH", "/loyalty/taps/stands/s-1")).toHaveLength(1));
    // The name only: a rename must not touch the till.
    expect(sent("PATCH", "/loyalty/taps/stands/s-1")[0].data).toEqual({ name: "Terrace" });
  });

  it("asks before a new address, saying the printed tag stops working", async () => {
    confirm.mockResolvedValue(false);
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "New address" }));
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(String(confirm.mock.calls[0][0].description)).toMatch(/printed tag .*stop working/i);
    expect(sent("POST", /new-url$/)).toHaveLength(0);

    confirm.mockResolvedValue(true);
    fireEvent.click(screen.getByRole("button", { name: "New address" }));
    expect(await screen.findByText("https://loyalty.madar-pos.cloud/api/public/loyalty/tap/MNOPQRSTUVWX")).toBeInTheDocument();
    expect(sent("POST", "/loyalty/taps/stands/s-1/new-url")).toHaveLength(1);
  });

  it("asks before removing a stand, saying the printed tag stops working", async () => {
    confirm.mockResolvedValue(false);
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(confirm.mock.calls[0][0].destructive).toBe(true);
    expect(String(confirm.mock.calls[0][0].description)).toMatch(/printed tag .*stop working/i);
    expect(sent("DELETE", /stands/)).toHaveLength(0);

    confirm.mockResolvedValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByLabelText("Stand name")).not.toBeInTheDocument());
    expect(sent("DELETE", "/loyalty/taps/stands/s-1")).toHaveLength(1);
  });

  it("adds a stand for a second counter", async () => {
    mount();
    fireEvent.change(await screen.findByLabelText("New stand's name"), { target: { value: "Drive-through" } });
    fireEvent.click(screen.getByRole("button", { name: "Add a stand" }));
    await waitFor(() => expect(screen.getAllByLabelText("Stand name")).toHaveLength(2));
    expect(sent("POST", "/loyalty/taps/stands")[0].data).toEqual({ branch_id: BRANCH, name: "Drive-through" });
    expect(screen.getByLabelText("New stand's name")).toHaveValue("");
  });

  it("says how to write the tag", async () => {
    mount();
    await theSwitch();
    expect(screen.getByText(/lock the tag so nobody can rewrite it/)).toBeInTheDocument();
  });

  it("a Free shop without Rewards reads the upgrade wording, and stays off", async () => {
    settings = { branch_id: BRANCH, enabled: false, stands: [] };
    refuse = new AxiosError("403", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 403,
      data: { code: "plan_feature", feature: "loyalty", error: "Rewards is part of the paid plan.", error_ar: "المكافآت ضمن الباقة المدفوعة." },
    } as AxiosResponse);
    mount();
    fireEvent.click(await theSwitch());
    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    const { getErrorMessage } = await import("@/data/api/errors");
    expect(vi.mocked(toast.error).mock.calls[0][0]).toBe(getErrorMessage(refuse));
    expect(await theSwitch()).not.toBeChecked();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount();
    const card = (await screen.findByRole("switch")).closest("[data-slot=card]") as HTMLElement;
    expect(within(card).getByRole("switch", { name: "التعرّف باللمس" })).toBeChecked();
    expect(within(card).getByRole("button", { name: "عنوان جديد" })).toBeInTheDocument();
  });
});

describe("useTapActions", () => {
  it("caches an answer under the branch it is for, never the branch on screen when it lands (sweep WEB-U11)", async () => {
    const qc = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    // Branch A's switch was pressed; the header has since moved to BRANCH.
    settings = { branch_id: "b-A", enabled: false, stands: [] };
    const { result } = renderHook(() => useTapActions(), { wrapper });
    await act(() => result.current.put.mutateAsync({ data: { branch_id: "b-A", enabled: true } }));
    expect(qc.getQueryData(getGetLoyaltyTapSettingsQueryKey({ branch_id: "b-A" }))).toMatchObject({ branch_id: "b-A", enabled: true });
    expect(qc.getQueryData(getGetLoyaltyTapSettingsQueryKey({ branch_id: BRANCH }))).toBeUndefined();
  });
});
