/**
 * "Order now" on the member's card: there when the server sends a link (the
 * shop takes online orders), absent otherwise, and never an `href` that is not
 * a web link.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CardView } from "@/data/api/generated/models";

let card: Partial<CardView> = {};
const tapLink = vi.hoisted(() => ({ mutate: vi.fn(), fails: false }));
vi.mock("@/data/api/generated/api", () => ({
  useLoyaltyCard: () => ({ data: card, isLoading: false, error: null, refetch: vi.fn() }),
  useLoyaltyCardTapLink: (opts?: { mutation?: { onError?: (e: unknown) => void } }) => ({
    isPending: false,
    mutate: (vars: { token: string }, cb?: { onSuccess?: (r: { linked: boolean }) => void; onError?: (e: unknown) => void }) => {
      tapLink.mutate(vars);
      if (tapLink.fails) {
        const e = new Error("Not available at this shop");
        opts?.mutation?.onError?.(e);
        cb?.onError?.(e);
      } else cb?.onSuccess?.({ linked: true });
    },
  }),
}));
vi.mock("@/components/loyalty-card/card-brand", () => ({ resolveBrand: () => ({ programName: "Test Rewards", orgName: "Test Shop" }) }));
vi.mock("./page-shell", () => ({
  LoyaltyPage: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
  PageNotice: () => null,
  PageSkeleton: () => null,
  usePageAccent: () => "#000",
}));
vi.mock("./card-press", () => ({
  PressStage: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PressedCard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PressRest: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
const drawn = vi.hoisted(() => ({ target: 0 }));
vi.mock("@/components/loyalty-card/loyalty-card", () => ({
  LoyaltyCard: (p: { target: number }) => {
    drawn.target = p.target;
    return null;
  },
}));
vi.mock("./card-orders", () => ({ CardOrders: () => null }));
vi.mock("./card-preferences", () => ({ CardPreferences: () => null }));
vi.mock("./rewards-list", () => ({ RewardsList: () => null }));
vi.mock("./social-links", () => ({ SocialLinks: () => null }));
vi.mock("./wallet-buttons", () => ({ WalletButtons: () => null }));
vi.mock("./use-pass-download", () => ({ usePassDownload: () => ({ phase: "idle" }) }));

const i18n = (await import("@/i18n")).default;
const { CardPage } = await import("./card-page");

const base = { name: "Sara", mode: "points", balance: 10, rewards: [], passes: { any: false }, brand: { social_links: [] }, timezone: "Africa/Cairo" } as unknown as Partial<CardView>;

beforeEach(async () => {
  card = { ...base };
  await i18n.changeLanguage("en");
});

describe("CardPage", () => {
  it("says hello by first name over the card", async () => {
    card = { ...base, name: "Sara Adel" };
    render(<CardPage token="card-token" />);
    expect(screen.getByRole("heading", { level: 1, name: "Hi Sara" })).toBeVisible();
  });

  it("still names the page for a screen reader when there is no name", () => {
    card = { ...base, name: "  " };
    render(<CardPage token="card-token" />);
    expect(screen.getByRole("heading", { level: 1, name: "Your Test Shop card" })).toHaveClass("sr-only");
  });

  it("greets in Arabic", async () => {
    await i18n.changeLanguage("ar");
    render(<CardPage token="card-token" />);
    expect(screen.getByRole("heading", { level: 1, name: "أهلاً Sara" })).toBeInTheDocument();
  });

  it("draws the published design with every track's balance and the member's code", async () => {
    const { cardRulesNow } = await import("@/lib/rules/card");
    const w = cardRulesNow()!;
    const colours = { background: "#0D6273", foreground: "#EFF3F4", label: "#B9DCE3" };
    const tracks = [
      { position: 1, name_en: "Coffee", name_ar: "قهوة", size: null, shape: "cup", colour: null, items: [], per_item: true, cap: null },
      { position: 2, name_en: "Sandwich", name_ar: "ساندوتش", size: 6, shape: "heart", colour: "#F2B33D", items: [], per_item: true, cap: null },
    ];
    const ctx = { mode: "visits" as const, tracks: [{ position: 1, size: 8 }, { position: 2, size: 6 }], has_photo: false };
    card = {
      ...base,
      mode: "visits",
      card: { revision: 2, design: w.card_default(colours, ctx, tracks as never), tracks, track_one_size: 8, stamp_unit: "stamp" },
      tracks: [{ position: 1, balance: 3 }, { position: 2, balance: 7 }],
    } as unknown as Partial<CardView>;
    drawn.target = 0;
    const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CardPage token="card-token" />
      </QueryClientProvider>,
    );
    const designed = await screen.findByRole("group", { name: "Test Shop card" });
    expect(designed.querySelector("svg")!.textContent).toContain("Coffee");
    expect(screen.getByText(/Sandwich · Reward ready/)).toBeTruthy(); // 7 of 6 on track 2
    expect(screen.getByRole("img", { name: "Your membership code" })).toBeTruthy();
    expect(drawn.target).toBe(0); // the classic card was never drawn
  });

  it("sizes the card by card_size when the server sends it", () => {
    card = { ...base, mode: "visits", next_reward_cost: 10, card_size: 8 } as Partial<CardView>;
    render(<CardPage token="card-token" />);
    expect(drawn.target).toBe(8);
    card = { ...base, mode: "visits", next_reward_cost: 10 };
    render(<CardPage token="card-token" />);
    expect(drawn.target).toBe(10);
  });
});

describe("CardPage — birthday gift", () => {
  // The end of the gift's last day in Cairo, written as the next midnight: the
  // page names the 21st, not the 22nd.
  const valid_until = "2026-11-21T22:00:00Z";

  it("says a free item is waiting, until its last day", () => {
    card = { ...base, birthday_gift: { status: "open", valid_until } } as Partial<CardView>;
    render(<CardPage token="card-token" />);
    expect(screen.getByText("Birthday gift")).toBeInTheDocument();
    expect(screen.getByText("A free item is waiting for you until 21 Nov 2026.")).toBeInTheDocument();
  });

  it("says it in Arabic", async () => {
    await i18n.changeLanguage("ar");
    card = { ...base, birthday_gift: { status: "open", valid_until } } as Partial<CardView>;
    render(<CardPage token="card-token" />);
    expect(screen.getByText("منتج مجاني بانتظارك حتى 21 نوفمبر 2026.")).toBeInTheDocument();
  });

  it("names the last day on the SHOP's clock, not Cairo's (sweep WEB-U3)", () => {
    // A New York shop: its gift ends at its own midnight, 05:00 UTC. On Cairo's
    // clock that moment is already the 22nd; the shop's day is the 21st.
    card = { ...base, timezone: "America/New_York", birthday_gift: { status: "open", valid_until: "2026-11-22T05:00:00Z" } } as Partial<CardView>;
    render(<CardPage token="card-token" />);
    expect(screen.getByText("A free item is waiting for you until 21 Nov 2026.")).toBeInTheDocument();
  });

  it("is a quiet line once claimed, and nothing when there is none", () => {
    card = { ...base, birthday_gift: { status: "claimed", valid_until } } as Partial<CardView>;
    const { unmount } = render(<CardPage token="card-token" />);
    expect(screen.getByText("You've used your birthday gift.")).toBeInTheDocument();
    expect(screen.queryByText(/free item is waiting/)).not.toBeInTheDocument();
    unmount();
    card = { ...base };
    render(<CardPage token="card-token" />);
    expect(screen.queryByText(/birthday gift/i)).not.toBeInTheDocument();
  });
});

describe("CardPage — Order now", () => {
  it("is the primary link when the server sends one", () => {
    card = { ...base, order_now_url: "https://order.example.test/now/card-token" };
    render(<CardPage token="card-token" />);
    expect(screen.getByRole("link", { name: "Order now" })).toHaveAttribute("href", "https://order.example.test/now/card-token");
  });

  it("is absent when the shop does not take online orders", () => {
    render(<CardPage token="card-token" />);
    expect(screen.queryByRole("link", { name: "Order now" })).not.toBeInTheDocument();
  });

  it("is never a link that is not a web link", () => {
    card = { ...base, order_now_url: "javascript:alert(1)" };
    render(<CardPage token="card-token" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    card = { ...base, order_now_url: "https://order.example.test/now/card-token" };
    render(<CardPage token="card-token" />);
    expect(screen.getByRole("link", { name: "اطلب الآن" })).toBeInTheDocument();
  });
});

describe("CardPage — tap to identify", () => {
  const BUTTON = "Use this phone at the tap stand";
  const READY = "This phone is set up for the tap stand.";
  beforeEach(() => {
    tapLink.mutate.mockClear();
    tapLink.fails = false;
  });

  it("changes nothing on the page while the shop has taps off (tap_linked absent)", () => {
    const before = render(<CardPage token="card-token" />);
    const html = before.container.innerHTML;
    before.unmount();
    // Absent and null are the same answer; neither adds a thing.
    card = { ...base, tap_linked: null };
    const after = render(<CardPage token="card-token" />);
    expect(after.container.innerHTML).toBe(html);
    expect(screen.queryByRole("button", { name: BUTTON })).not.toBeInTheDocument();
    expect(screen.queryByText(READY)).not.toBeInTheDocument();
    expect(html).not.toMatch(/tap stand/i);
  });

  it("offers this phone to the stand when it is not linked, links it, then says so", async () => {
    card = { ...base, tap_linked: false };
    render(<CardPage token="card-token" />);
    expect(screen.queryByText(READY)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: BUTTON }));
    expect(tapLink.mutate).toHaveBeenCalledWith({ token: "card-token" });
    expect(await screen.findByText(READY)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: BUTTON })).not.toBeInTheDocument();
  });

  it("only says it is set up when this phone is linked already", () => {
    card = { ...base, tap_linked: true };
    render(<CardPage token="card-token" />);
    expect(screen.getByText(READY)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: BUTTON })).not.toBeInTheDocument();
  });

  it("says why when the link is refused, and keeps the button", async () => {
    const { toast } = await import("@/components/ui/toast");
    tapLink.fails = true;
    card = { ...base, tap_linked: false };
    render(<CardPage token="card-token" />);
    fireEvent.click(screen.getByRole("button", { name: BUTTON }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Not available at this shop"));
    expect(screen.getByRole("button", { name: BUTTON })).toBeInTheDocument();
    expect(screen.queryByText(READY)).not.toBeInTheDocument();
  });

  it("reads in Arabic", async () => {
    await i18n.changeLanguage("ar");
    card = { ...base, tap_linked: false };
    render(<CardPage token="card-token" />);
    expect(screen.getByRole("button", { name: "استخدام هذا الهاتف عند حامل اللمس" })).toBeInTheDocument();
  });
});
