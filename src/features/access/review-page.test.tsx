/**
 * Access ▸ Review bulk select: pick many flags (or all shown), resolve them in
 * one call with an optional note, and show the result honestly — including the
 * ids the server could not resolve. Hidden entirely without `approvals.review`.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";

import type { ReplayFlag } from "@/data/api/generated/models";

const flag = (id: number, over: Partial<ReplayFlag> = {}): ReplayFlag => ({
  id,
  branch_id: "b-1",
  op: "CreateOrder",
  author_id: "u-1",
  author_name: `Teller ${id}`,
  capability: "orders.void",
  details: {},
  reason: "unauthorized_offline",
  occurred_at: "2026-09-17T10:00:00Z",
  created_at: "2026-09-17T10:00:01Z",
  reviewed_at: null,
  reviewed_by: null,
  ...over,
});

let rows: ReplayFlag[] = [];
let held: string[] = ["approvals.review"];
let bulkResult: { resolved: number[]; pending: { id: number; reason: string }[] } = { resolved: [], pending: [] };
const bulkMutate = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  useListFlags: () => ({ data: rows, isLoading: false, isFetching: false, error: null, refetch: vi.fn() }),
  useReviewFlag: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
  useBulkReviewFlags: (opts?: { mutation?: { onSuccess?: (r: unknown) => void } }) => ({
    isPending: false,
    mutate: (v: unknown) => {
      bulkMutate(v);
      opts?.mutation?.onSuccess?.(bulkResult);
    },
  }),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  const authz = () =>
    real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} });
  return {
    ...real,
    useAuthz: () => authz(),
    useCan: (cap: string) => authz().can(cap as never),
  };
});

const { toast } = await import("@/components/ui/toast");
const { fmtMoney } = await import("@/lib/format");

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ReviewPage } = await import("./review-page");

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReviewPage />
    </QueryClientProvider>,
  );

beforeEach(() => {
  held = ["approvals.review"];
  rows = [flag(1), flag(2), flag(3, { reviewed_at: "2026-09-17T12:00:00Z", reviewed_by: "u-9" })];
  bulkResult = { resolved: [], pending: [] };
  bulkMutate.mockClear();
});

describe("ReviewPage bulk select", () => {
  it("has no checkboxes or bulk bar without approvals.review", () => {
    held = [];
    renderPage();
    expect(screen.queryByTestId("flag-select-all")).not.toBeInTheDocument();
    expect(screen.queryByTestId("flag-bulk-bar")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mark reviewed/ })).not.toBeInTheDocument();
  });

  it("resolves the picked flags with the note in one call", async () => {
    bulkResult = { resolved: [1, 2], pending: [] };
    renderPage();
    await userEvent.click(screen.getByTestId("flag-pick-1"));
    await userEvent.click(screen.getByTestId("flag-pick-2"));
    expect(screen.getByTestId("flag-bulk-bar")).toHaveTextContent("2 selected");
    await userEvent.type(screen.getByTestId("flag-bulk-note"), "checked with the manager");
    await userEvent.click(screen.getByTestId("flag-bulk-resolve"));
    expect(bulkMutate).toHaveBeenCalledWith({ data: { flag_ids: [1, 2], note: "checked with the manager" } });
    expect(vi.mocked(toast.success).mock.calls).toEqual([["Resolved 2"]]);
    expect(toast.warning).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.queryByTestId("flag-bulk-bar")).not.toBeInTheDocument();
  });

  it("select-all takes every open flag shown and never an already-reviewed one", async () => {
    bulkResult = { resolved: [1, 2], pending: [] };
    renderPage();
    expect(screen.queryByTestId("flag-pick-3")).not.toBeInTheDocument();
    await userEvent.click(screen.getByTestId("flag-select-all"));
    await userEvent.click(screen.getByTestId("flag-bulk-resolve"));
    expect(bulkMutate).toHaveBeenCalledWith({ data: { flag_ids: [1, 2], note: undefined } });
  });

  it("shows a partial result with every id the server refused and why", async () => {
    bulkResult = { resolved: [1], pending: [{ id: 2, reason: "no such open flag in this org" }] };
    renderPage();
    await userEvent.click(screen.getByTestId("flag-select-all"));
    await userEvent.click(screen.getByTestId("flag-bulk-resolve"));
    const [msg, o] = vi.mocked(toast.warning).mock.calls[0]!;
    expect(msg).toBe("Resolved 1, 1 could not be resolved");
    expect(String(o?.description)).toContain("#2: no such open flag in this org");
  });

  it("speaks Arabic too", async () => {
    await i18n.changeLanguage("ar");
    renderPage();
    await userEvent.click(screen.getByTestId("flag-pick-1"));
    expect(screen.getByTestId("flag-bulk-resolve")).toHaveTextContent("تمييز 1 كمراجَع");
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });
});

describe("ReviewPage — staff drink replay flags", () => {
  const CAP = "orders.staff_drink.record";
  const DETAILS = [
    "comp_mismatch",
    "overspent",
    "device_overcounted",
    "duplicate_id",
    "pool_off",
    "no_eligible_items",
    "item_not_eligible",
    "note_required",
  ];

  it("says what happened in words, never as a raw capability:detail key", () => {
    rows = DETAILS.map((d, i) => flag(i + 1, { capability: `${CAP}:${d}` }));
    const { container } = renderPage();
    expect(screen.getByText("Staff drink: the till gave a different amount free than the server priced")).toBeInTheDocument();
    expect(screen.getByText("Staff drink: the same drink was already rung on another order")).toBeInTheDocument();
    expect(screen.getAllByText("Record a staff drink")).toHaveLength(DETAILS.length);
    // No key leaks, no untranslated i18n path, and the fixed reason — which
    // would read "without the permission" — is not what these rows say.
    expect(container.textContent).not.toContain(CAP);
    expect(container.textContent).not.toContain("access.review.details");
    expect(screen.queryByText("Done offline without the permission")).not.toBeInTheDocument();
  });

  it("leaves the plain permission flag, and any detail it has no words for, as they were", () => {
    rows = [flag(1, { capability: CAP }), flag(2, { capability: "orders.discount.preset:inactive" })];
    renderPage();
    expect(screen.getAllByText("Done offline without the permission")).toHaveLength(2);
    expect(screen.getByText(CAP)).toBeInTheDocument();
    expect(screen.getByText("orders.discount.preset:inactive")).toBeInTheDocument();
  });

  it("has Arabic for every detail", async () => {
    await i18n.changeLanguage("ar");
    try {
      rows = DETAILS.map((d, i) => flag(i + 1, { capability: `${CAP}:${d}` }));
      const { container } = renderPage();
      expect(screen.getByText("مشروب موظفين: المبلغ المجاني الذي سجّله الكاشير يختلف عمّا حسبه الخادم")).toBeInTheDocument();
      expect(screen.getAllByText("تسجيل مشروب موظفين")).toHaveLength(DETAILS.length);
      expect(container.textContent).not.toMatch(/Staff drink|access\.review|orders\.staff_drink/);
    } finally {
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });
});

describe("ReviewPage — a dose outside its size's range", () => {
  const CELL = "orders.dose:outside_range";

  it("says what happened in words, in the tone of something to look at", () => {
    rows = [flag(1, { capability: CELL })];
    const { container } = renderPage();
    const pill = screen.getByText("A dose rung offline is outside what its size allows today. It was kept as dialled.");
    expect(pill).toBeInTheDocument();
    expect(container.textContent).not.toContain("access.review.details");
    expect(screen.queryByText("Done offline without the permission")).not.toBeInTheDocument();
  });

  it("has Arabic", async () => {
    await i18n.changeLanguage("ar");
    try {
      rows = [flag(1, { capability: CELL })];
      renderPage();
      expect(screen.getByText("جرعة سُجّلت بدون اتصال خارج ما يسمح به حجمها اليوم. تم الإبقاء عليها كما سُجّلت.")).toBeInTheDocument();
    } finally {
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });
});

describe("ReviewPage — a sale rung over the amount limits", () => {
  const CELL = "orders.create:amount_over_cap";

  it("says what happened in words, in the tone of something to look at", () => {
    rows = [flag(1, { capability: CELL })];
    const { container } = renderPage();
    const pill = screen.getByText("A sale rung on a till has a price or quantity over the limit. It was kept as rung.");
    expect(pill.closest("[data-tone]")).toHaveAttribute("data-tone", "warning");
    expect(container.textContent).not.toContain("access.review.details");
    expect(screen.queryByText("Done offline without the permission")).not.toBeInTheDocument();
  });

  it("has Arabic", async () => {
    await i18n.changeLanguage("ar");
    try {
      rows = [flag(1, { capability: CELL })];
      renderPage();
      expect(screen.getByText("بيع سُجّل على الكاشير فيه سعر أو كمية أكبر من الحد المسموح. تم الإبقاء عليه كما سُجّل.")).toBeInTheDocument();
    } finally {
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });
});

describe("ReviewPage — a sale queued by someone removed before the till sent it", () => {
  // The backend used to refuse these (403), leaving the sale dead on the till
  // and the drawer short; now it keeps the sale under their name and flags it
  // (account changes, 2026-12-09).
  const CELLS = ["pos.sign_in:author_deleted", "pos.sign_in:author_inactive"];

  it("says what happened in words, as something to look at", () => {
    rows = CELLS.map((c, i) => flag(i + 1, { capability: c }));
    const { container } = renderPage();
    const deleted = screen.getByText("Rung while they were on the till; their account was deleted before the till sent it");
    const inactive = screen.getByText("Rung while they were on the till; their account was deactivated before the till sent it");
    for (const pill of [deleted, inactive]) expect(pill.closest("[data-tone]")).toHaveAttribute("data-tone", "warning");
    expect(screen.getAllByText("Sign in at a till with a PIN")).toHaveLength(CELLS.length);
    expect(container.textContent).not.toContain("pos.sign_in");
    expect(container.textContent).not.toContain("access.review.details");
    expect(screen.queryByText("Done offline without the permission")).not.toBeInTheDocument();
  });

  it("has Arabic", async () => {
    await i18n.changeLanguage("ar");
    try {
      rows = CELLS.map((c, i) => flag(i + 1, { capability: c }));
      const { container } = renderPage();
      expect(screen.getByText("سُجّلت أثناء عمله على الكاشير، وحُذف حسابه قبل أن يرسلها الكاشير")).toBeInTheDocument();
      expect(screen.getByText("سُجّلت أثناء عمله على الكاشير، وعُطّل حسابه قبل أن يرسلها الكاشير")).toBeInTheDocument();
      expect(container.textContent).not.toMatch(/Rung while|access\.review|pos\.sign_in/);
    } finally {
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });
});

describe("ReviewPage — bill and trust flags, with what their details add", () => {
  const trust = () => [
    flag(1, { reason: "bill_mismatch", capability: "orders.create:till_total_mismatch", details: { server_total: 12_000, till_total: 11_500 } }),
    flag(2, { reason: "settled_twice", capability: "orders.create:settle_duplicate", details: { booked_total: 30_000, other_total: 29_000 } }),
    flag(3, { reason: "approved_offline", capability: "orders.refund", approver_name: "Karim Saleh", details: { token_problem: "token expired" } }),
    flag(4, { reason: "author_not_on_device", capability: "pos.sign_in", details: { claimed_author_name: "Mona Adel" } }),
    flag(5, { reason: "discarded", capability: "orders.void", details: { amount_minor: 5_000, approver_name: "Karim Saleh", last_error: "SERVER SAID NO" } }),
    flag(6, { reason: "value_unknown", capability: "inventory.waste.record", details: { stated_value_minor: 4_250, approver_id: "u-9", approver_name: "Karim Saleh" } }),
  ];

  it("names each reason in words, in its tone, with the detail line under it", () => {
    rows = trust();
    const { container } = renderPage();
    const tones: [string, string][] = [
      ["The till charged a different total than the bill", "warning"],
      ["The same bill was paid on two tills", "danger"],
      ["A manager approved on the till without the server checking the PIN", "warning"],
      ["Recorded under the person signed in: the named person was not signed in on this till", "danger"],
      ["A refused record was thrown away on the till", "danger"],
      ["A waste the server could not value was approved for the till's figure", "warning"],
    ];
    for (const [words, tone] of tones) expect(screen.getByText(words).closest("[data-tone]")).toHaveAttribute("data-tone", tone);
    const lines = screen.getAllByTestId("flag-detail").map((n) => n.textContent);
    expect(lines).toEqual([
      `Bill ${fmtMoney(12_000)} · the till took ${fmtMoney(11_500)}`,
      `Booked ${fmtMoney(30_000)} · the other till took ${fmtMoney(29_000)}`,
      "Approved by Karim Saleh",
      "It named Mona Adel",
      `Thrown away: ${fmtMoney(5_000)} · Approved by Karim Saleh`,
      `The till's figure: ${fmtMoney(4_250)} · Approved by Karim Saleh`,
    ]);
    // The server's own English never reaches the owner, nor a raw reason key.
    expect(container.textContent).not.toMatch(/token expired|SERVER SAID NO|access\.review|bill_mismatch|approved_offline|value_unknown/);
  });

  it("shows no detail line when the details have nothing to add", () => {
    rows = [flag(1, { reason: "bill_mismatch", details: {} }), flag(2, { reason: "approved_offline", details: {} })];
    renderPage();
    expect(screen.getByText("The till charged a different total than the bill")).toBeInTheDocument();
    expect(screen.queryByTestId("flag-detail")).not.toBeInTheDocument();
  });

  it("has Arabic", async () => {
    await i18n.changeLanguage("ar");
    try {
      rows = trust();
      const { container } = renderPage();
      expect(screen.getByText("دُفعت الفاتورة نفسها على جهازين")).toBeInTheDocument();
      expect(screen.getByText("حُذف سجل مرفوض من الجهاز")).toBeInTheDocument();
      expect(screen.getByText("اعتُمد هدر لم يستطع الخادم تقدير قيمته بالقيمة المسجّلة على الجهاز")).toBeInTheDocument();
      expect(screen.getAllByTestId("flag-detail").map((n) => n.textContent)).toContain("كانت باسم Mona Adel");
      expect(container.textContent).not.toMatch(/Bill |Approved by|It named|Thrown away|The till's figure|access\.review/);
    } finally {
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });
});
