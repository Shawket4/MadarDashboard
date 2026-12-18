import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PreviewResponse } from "@/data/api/generated/models";

const response: PreviewResponse = {
  size_label: "Can",
  quantity: 1,
  price: {
    base: 15000,
    options: [
      { option_id: "oat", name: "Oat", price_delta: 5500, reason: "swap over Full Cream" },
      { option_id: "caramel", name: "Caramel", price_delta: 3000, reason: "adds" },
    ],
    total: 23500,
  },
  deductions: [
    { ingredient_id: "i1", name: "Oat Milk", category_slug: "milk", quantity: 250, unit: "g", source: "swap", note: "swapped from Full Cream Milk", skipped: false },
    { ingredient_id: "i2", name: "Straw", category_slug: "packaging", quantity: 1, unit: "pcs", source: "packaging", note: "skipped on dine-in", skipped: true },
  ],
  cost: { total: 3840, cost_missing: false, margin_pct: 0.84 },
  warnings: [{ rule: "F4", message: "No milk line" }],
  defaults: { "g-milk": "full" },
};

const customInstance = vi.fn().mockResolvedValue(response);
vi.mock("@/data/api/custom-instance", () => ({ customInstance: (...a: unknown[]) => customInstance(...a) }));

await import("@/i18n");
const { PreviewPanel } = await import("./preview-panel");

const studio = {
  id: "m-1",
  sizes: [{ id: "s1", label: "Can", price: 15000, is_active: true, sort: 0, recipe: [], cost_incomplete: false }],
  options: [],
  modifier_groups: [
    {
      attachment_id: "a", group_id: "g-milk", is_required: true, min: 1, max: 1, name: "Milk", name_translations: null,
      selection_type: "single", sort: 0,
      options: [
        { id: "full", name: "Full Cream", price: 0, included: true, is_active: true, is_default: false, recipe: [], cost_incomplete: false },
        { id: "oat", name: "Oat", price: 5500, included: true, is_active: true, is_default: false, recipe: [], cost_incomplete: false },
      ],
    },
  ],
} as never;

describe("PreviewPanel", () => {
  it("renders the price line, a struck-through skipped packaging row and warnings", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={qc}><PreviewPanel studio={studio} /></QueryClientProvider>);

    expect(await screen.findByTestId("preview-price-line", {}, { timeout: 3000 })).toHaveTextContent("150 + 55 + 30 = 235");
    const straw = screen.getByText(/Straw/).closest("li")!;
    expect(straw).toHaveAttribute("data-skipped", "true");
    expect(straw.querySelector(".line-through")).not.toBeNull();
    expect(within(straw).getByText(/skipped on dine-in/)).toBeInTheDocument();
    expect(screen.getByText("F4")).toBeInTheDocument();
    expect(customInstance).toHaveBeenCalledWith(
      expect.objectContaining({ url: "/menu-items/m-1/preview", method: "POST", data: expect.objectContaining({ quantity: 1, service_mode: "takeaway" }) }),
      undefined, // the generated client's per-request options
    );
  });

  it("W8 (MENU-STUDIO-113) a single-price item shows no Size row, never the raw one_size", () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const simple = {
      ...(studio as object),
      sizes: [{ id: "s1", label: "one_size", price: 15000, is_active: true, sort: 0, recipe: [], cost_incomplete: false }],
    } as never;
    render(<QueryClientProvider client={qc}><PreviewPanel studio={simple} /></QueryClientProvider>);
    expect(screen.queryByText("one_size")).not.toBeInTheDocument();
    expect(screen.queryByText("Size")).not.toBeInTheDocument();
  });

  it("a dose group is dialled as an amount, never ticked", async () => {
    const dose = {
      group_id: "g-dose", group_name: "Coffee dose", option_id: "coffee", option_name: "Coffee",
      rule: { min: 0, max: 30, step: 0.5, default: 7, decimals: 1, unit: "g" },
      by_size: { Can: 3.5 }, max_by_size: { Can: 15 }, doubles_up: false,
    };
    customInstance.mockImplementation((req: { url: string }) => Promise.resolve(req.url.endsWith("/doses") ? [dose] : response));
    const dosed = {
      ...(studio as object),
      modifier_groups: [
        {
          attachment_id: "d", group_id: "g-dose", is_required: false, min: 0, max: 1, name: "Coffee dose", name_translations: null,
          selection_type: "single", sort: 1,
          options: [{ id: "coffee", name: "Coffee", price: 0, included: true, is_active: true, is_default: false, recipe: [], cost_incomplete: false }],
        },
      ],
    } as never;
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={qc}><PreviewPanel studio={dosed} /></QueryClientProvider>);
    expect(await screen.findByLabelText("Coffee dose: amount", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(await screen.findByText("Starts at 3.5 g, up to 15.0 g for this size.", {}, { timeout: 3000 })).toBeInTheDocument();
    // Left empty, the field shows the start: the server previews the drink at it.
    expect(screen.getByLabelText("Coffee dose: amount")).toHaveAttribute("placeholder", "3.5");
    expect(screen.queryByRole("button", { name: "Coffee" })).not.toBeInTheDocument();
    customInstance.mockResolvedValue(response);
  });

  it("an optional dose reads Not set while empty, and says it is none until an amount is set (N6)", async () => {
    const i18n = (await import("@/i18n")).default;
    const sugar = {
      group_id: "g-sugar", group_name: "Sugar", option_id: "sugar", option_name: "Sugar",
      rule: { min: 0, max: 4, step: 0.5, default: 1, decimals: 1, unit: "tsp", optional: true, stops: [] },
      by_size: {}, max_by_size: {}, doubles_up: false, stops: [], stops_source: "none",
    };
    customInstance.mockImplementation((req: { url: string }) => Promise.resolve(req.url.endsWith("/doses") ? [sugar] : response));
    const sweet = {
      ...(studio as object),
      modifier_groups: [
        {
          attachment_id: "s", group_id: "g-sugar", is_required: false, min: 0, max: 1, name: "Sugar", name_translations: null,
          selection_type: "single", sort: 1,
          options: [{ id: "sugar", name: "Sugar", price: 0, included: true, is_active: true, is_default: false, recipe: [], cost_incomplete: false }],
        },
      ],
    } as never;
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { unmount } = render(<QueryClientProvider client={qc}><PreviewPanel studio={sweet} /></QueryClientProvider>);
    const field = await screen.findByLabelText("Sugar: amount", {}, { timeout: 3000 });
    // Not its start: the server previews an untouched optional dose without it.
    expect(field).toHaveAttribute("placeholder", "Not set");
    expect(screen.getByText("Optional: none until an amount is set. Opens at 1.0 tsp, up to 4.0 tsp for this size.")).toBeInTheDocument();
    expect(screen.queryByText(/^Starts at/)).not.toBeInTheDocument();
    unmount();

    await i18n.changeLanguage("ar");
    render(<QueryClientProvider client={qc}><PreviewPanel studio={sweet} /></QueryClientProvider>);
    expect(await screen.findByText("اختيارية: لا شيء حتى تُحدَّد كمية. تبدأ من 1.0 tsp وتصل إلى 4.0 tsp لهذا الحجم.", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("غير محدد")).toBeInTheDocument();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    customInstance.mockResolvedValue(response);
  });
});
