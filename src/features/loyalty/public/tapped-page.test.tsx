/**
 * `/tapped/<code>?r=<outcome>`: what a phone shows after it touched a stand.
 *
 * The requests are the real generated ones, caught at the transport. The rule
 * above all others is pinned first: this page NEVER calls the tap endpoint
 * (`/public/loyalty/tap/<code>`), whatever the outcome and whatever is
 * pressed. Only a real tap of the tag rings the till; a reload, a Back, or a
 * finished link must not.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TapLinkResult, TapStandInfo } from "@/data/api/generated/models";

import { TAP_OUTCOMES, type TapOutcome } from "./tap-outcome";

const CODE = "ABCDEFGHIJKL";
const PHONE = "201001234567";
const brand = {
  org_name: "Bean & Brew", program_name: "Rewards", program_name_ar: "مكافآت", logo_url: null, logo_is_mark: false,
  card_image_url: null, background_color: "#0D6273", foreground_color: "#EFF3F4", label_color: "#2E94A6", social_links: [],
};

let stand: TapStandInfo;
let linkAnswer: TapLinkResult | AxiosError;
let standFails = false;
let codeJustSent = false;
const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string) => calls.filter((c) => c.method === method && c.url === url);

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (url === `/public/loyalty/tap-stand/${CODE}`) {
      if (standFails) throw new AxiosError("down", "ERR_NETWORK");
      return stand;
    }
    if (url === "/public/loyalty/join-info") return { branch_id: "b-1", branch_name: "Zamalek", brand, enabled: true };
    if (url === "/public/otp/request") {
      if (codeJustSent)
        throw new AxiosError("409", "ERR_BAD_REQUEST", undefined, undefined, { status: 409, data: { error: "Conflict: A code was just sent" } } as AxiosResponse);
      return { sent: true };
    }
    if (url === "/public/otp/verify") return { device_token: "dt" };
    if (method === "POST" && url === "/public/loyalty/tap-link") {
      if (linkAnswer instanceof AxiosError) throw linkAnswer;
      return linkAnswer;
    }
    if (method === "DELETE" && url === "/public/loyalty/tap-link") return undefined;
    throw new Error(`unexpected request: ${method} ${url}`);
  },
}));

const i18n = (await import("@/i18n")).default;
const { TappedPage } = await import("./tapped-page");
const { clearDeviceToken, getDeviceToken, setDeviceToken } = await import("@/features/public-shell/guest");

const mount = (outcome: TapOutcome, code = CODE) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TappedPage code={code} outcome={outcome} />
    </QueryClientProvider>,
  );

const heading = (name: string | RegExp) => screen.findByRole("heading", { level: 1, name });
const tapCalls = () => calls.filter((c) => (c.url ?? "").includes("/public/loyalty/tap/"));

/** Type the number and the WhatsApp code, as a person would. */
async function proveNumber(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByRole("textbox", { name: "Your WhatsApp number" }), "01001234567");
  await user.click(screen.getByRole("button", { name: "Send me a code" }));
  const boxes = await screen.findAllByRole("textbox", { name: /Verification code/i });
  await user.type(boxes[0], "1234");
}

beforeEach(async () => {
  stand = { active: true, branch_id: "b-1", org_id: "o-1", linked: true, name: "Sara Adel" };
  linkAnswer = { linked: true, name: "Sara Adel" };
  standFails = false;
  codeJustSent = false;
  calls.length = 0;
  clearDeviceToken(PHONE);
  await i18n.changeLanguage("en");
});

describe("the page never taps", () => {
  it.each([...TAP_OUTCOMES])("makes no request to the tap endpoint for r=%s, linked or not", async (outcome) => {
    for (const linked of [true, false]) {
      stand = { ...stand, linked, name: linked ? "Sara Adel" : undefined };
      mount(outcome);
      await screen.findByRole("heading", { level: 1 });
      await waitFor(() => expect(sent("GET", "/public/loyalty/join-info")).not.toHaveLength(0));
      expect(tapCalls()).toEqual([]);
      cleanup();
    }
  });

  it("does not tap after linking, after unlinking, or on a retry", async () => {
    const user = userEvent.setup();
    stand = { ...stand, linked: false, name: undefined };
    mount("link");
    await proveNumber(user);
    await heading("Done, Sara Adel.");
    await user.click(screen.getByRole("button", { name: "Unlink this phone" }));
    await waitFor(() => expect(sent("DELETE", "/public/loyalty/tap-link")).toHaveLength(1));
    cleanup();

    standFails = true;
    mount("sent");
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    expect(tapCalls()).toEqual([]);
    // Every request this page made, by path: the stand, the shop, the code, the link.
    expect([...new Set(calls.map((c) => c.url))].sort()).toEqual([
      "/public/loyalty/join-info",
      "/public/loyalty/tap-link",
      `/public/loyalty/tap-stand/${CODE}`,
      "/public/otp/request",
      "/public/otp/verify",
    ]);
  });

  it("has no way to: its source names neither the tap address nor its client", () => {
    const src = readFileSync(join(process.cwd(), "src/features/loyalty/public/tapped-page.tsx"), "utf8");
    expect(src).not.toMatch(/loyalty\/tap\//);
    expect(src).not.toMatch(/\b(useLoyaltyTap|loyaltyTap|getLoyaltyTapQuery\w*)\b(?!Stand|Link|Unlink)/);
    expect(src).not.toMatch(/location\.(href|assign|replace)|window\.open/);
  });
});

describe("what each outcome says", () => {
  it.each([
    ["sent", "Your card is on the till.", "Sara Adel, the cashier can see it now."],
    ["waiting", "Your card is already on the till.", /cashier can see it/],
    ["cooldown", "You just tapped.", "Give it a moment and tap again."],
    ["busy", "The till is busy.", "Tap again in a moment."],
    ["offline", "The till isn't connected right now.", "Show your card's code to the cashier instead."],
    ["off", "This stand isn't active.", "Show your card's code to the cashier."],
  ] as const)("r=%s", async (outcome, title, body) => {
    mount(outcome);
    expect(await heading(title)).toBeInTheDocument();
    expect(screen.getByText(body)).toBeInTheDocument();
  });

  it("wears the shop's name, asked for by the stand's branch", async () => {
    mount("sent");
    await heading("Your card is on the till.");
    await waitFor(() => expect(sent("GET", "/public/loyalty/join-info")[0]?.params).toEqual({ branch_id: "b-1" }));
    expect(await screen.findByText("Bean & Brew")).toBeInTheDocument();
    expect(document.title).toBe("Rewards · Bean & Brew");
  });

  it("says the stand isn't active when the server says so, whatever r claims", async () => {
    stand = { active: false, linked: false };
    mount("sent");
    expect(await heading("This stand isn't active.")).toBeInTheDocument();
    expect(sent("GET", "/public/loyalty/join-info")).toHaveLength(0);
  });

  it("asks nothing at all for a code that is not a stand code", async () => {
    mount("sent", "../../x");
    expect(await heading("This stand isn't active.")).toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it("offers a retry when the stand could not be read", async () => {
    standFails = true;
    mount("sent");
    expect(await heading("We couldn't load this page")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount("busy");
    expect(await heading("الكاشير مشغول.")).toBeInTheDocument();
    expect(screen.getByText("المس الحامل مرة أخرى بعد لحظة.")).toBeInTheDocument();
  });
});

describe("r=link: this phone is not linked", () => {
  beforeEach(() => {
    stand = { ...stand, linked: false, name: undefined };
  });

  // Owner, 2026-12-04: one tap carries the whole way. The server remembered
  // the tap that brought this phone here and rang the till once it was linked.
  it("proves the number and says the card is on the till: no second tap", async () => {
    linkAnswer = { linked: true, name: "Sara Adel", tap: { code: CODE, outcome: "sent" } };
    const user = userEvent.setup();
    mount("link");
    await proveNumber(user);
    expect(await heading("Your card is on the till.")).toBeInTheDocument();
    expect(screen.getByText("Sara Adel, the cashier can see it now.")).toBeInTheDocument();
    expect(screen.queryByText("Tap the stand again.")).not.toBeInTheDocument();
    // Still no request to the tag's own address: the server did the ringing.
    expect(sent("GET", `/public/loyalty/tap/${CODE}`)).toHaveLength(0);
  });

  it("the till was not connected when the phone was proved: says so", async () => {
    linkAnswer = { linked: true, name: "Sara Adel", tap: { code: CODE, outcome: "offline" } };
    const user = userEvent.setup();
    mount("link");
    await proveNumber(user);
    expect(await heading("The till isn't connected right now.")).toBeInTheDocument();
  });

  it("with no tap waiting (it ran out) it links and says to tap again", async () => {
    const user = userEvent.setup();
    mount("link");
    expect(await heading("This phone isn't linked to a card yet.")).toBeInTheDocument();
    await proveNumber(user);
    expect(await heading("Done, Sara Adel.")).toBeInTheDocument();
    expect(screen.getByText("Tap the stand again.")).toBeInTheDocument();
    expect(sent("POST", "/public/loyalty/tap-link")[0].data).toEqual({ code: CODE, phone: PHONE, device_token: "dt" });
    expect(getDeviceToken(PHONE)).toBe("dt");
  });

  it("takes \"a code was just sent\" as sent: the code already out still works", async () => {
    const user = userEvent.setup();
    codeJustSent = true;
    mount("link");
    await proveNumber(user);
    expect(await heading("Done, Sara Adel.")).toBeInTheDocument();
  });

  it("skips the code for a number this device already proved", async () => {
    const user = userEvent.setup();
    setDeviceToken(PHONE, "kept");
    mount("link");
    await user.type(await screen.findByRole("textbox", { name: "Your WhatsApp number" }), "01001234567");
    await user.click(screen.getByRole("button", { name: "Send me a code" }));
    expect(await heading("Done, Sara Adel.")).toBeInTheDocument();
    expect(sent("POST", "/public/otp/request")).toHaveLength(0);
    expect(sent("POST", "/public/loyalty/tap-link")[0].data).toEqual({ code: CODE, phone: PHONE, device_token: "kept" });
  });

  it("a number with no card here gets the way to join, at the stand's branch", async () => {
    const user = userEvent.setup();
    linkAnswer = { linked: false };
    mount("link");
    await proveNumber(user);
    expect(await heading("This number has no card here yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get my card" })).toHaveAttribute("href", "/join/b-1");
  });

  it("forgets a proof the server no longer honours, and asks for the number again", async () => {
    const user = userEvent.setup();
    setDeviceToken(PHONE, "stale");
    linkAnswer = new AxiosError("401", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 401,
      data: { error: "Unauthorized: Verify your phone number first" },
    } as AxiosResponse);
    mount("link");
    await user.type(await screen.findByRole("textbox", { name: "Your WhatsApp number" }), "01001234567");
    await user.click(screen.getByRole("button", { name: "Send me a code" }));
    expect(await screen.findByText("We couldn't confirm that number. Enter it again and we'll send you a code.")).toBeInTheDocument();
    expect(getDeviceToken(PHONE)).toBeNull();
    expect(screen.getByRole("textbox", { name: "Your WhatsApp number" })).toBeInTheDocument();
  });

  it("a phone that is linked by now (a reload after linking) is told to tap again", async () => {
    stand = { ...stand, linked: true, name: "Sara Adel" };
    mount("link");
    expect(await heading("Done, Sara Adel.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});

describe("Not you?", () => {
  it("unlinks this phone and goes to the link step", async () => {
    const user = userEvent.setup();
    mount("sent");
    await heading("Your card is on the till.");
    expect(screen.getByText("Not Sara Adel?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unlink this phone" }));
    expect(await heading("This phone isn't linked to a card yet.")).toBeInTheDocument();
    expect(sent("DELETE", "/public/loyalty/tap-link")[0].params).toEqual({ code: CODE });
    expect(screen.queryByText("Not Sara Adel?")).not.toBeInTheDocument();
  });

  it("is not offered to a phone that is not linked", async () => {
    stand = { ...stand, linked: false, name: undefined };
    mount("busy");
    await heading("The till is busy.");
    expect(screen.queryByRole("button", { name: "Unlink this phone" })).not.toBeInTheDocument();
  });
});
