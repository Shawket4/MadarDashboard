import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mutate = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  useReorderCategories: () => ({ mutate, isPending: false }),
}));

await import("@/i18n");
const { CategoryReorderList } = await import("./category-reorder-list");

const CATEGORIES = [
  { id: "c-1", org_id: "org-1", name: "Drinks", name_translations: {}, image_url: null, display_order: 0, is_active: true },
  { id: "c-2", org_id: "org-1", name: "Food", name_translations: {}, image_url: null, display_order: 1, is_active: true },
];

describe("CategoryReorderList", () => {
  it("renders categories in order with drag handles and move buttons", () => {
    render(<CategoryReorderList orgId="org-1" categories={CATEGORIES as never} />);
    const names = screen.getAllByText(/Drinks|Food/).map((el) => el.textContent);
    expect(names).toEqual(["Drinks", "Food"]);
    // Keyboard-accessible fallback: up/down move buttons per row.
    expect(screen.getAllByLabelText("Move up")).toHaveLength(2);
    expect(screen.getAllByLabelText("Move down")).toHaveLength(2);
  });

  it("moving the first row down persists the new order via the reorder endpoint", () => {
    render(<CategoryReorderList orgId="org-1" categories={CATEGORIES as never} />);
    const downButtons = screen.getAllByLabelText("Move down");
    fireEvent.click(downButtons[0]);
    expect(mutate).toHaveBeenCalledWith({ data: { org_id: "org-1", ordered_ids: ["c-2", "c-1"] } });
  });

  it("shows each category's resolved picture, and its own picture when the server sends none", () => {
    const rows = [
      { ...CATEGORIES[0], resolved_image: { source: "matched", catalog_key: "drinks", url: "https://api.test/category-images/drinks.svg?v=1" } },
      // A server from before the feature: no resolved_image, the category's own picture.
      { ...CATEGORIES[1], image_url: "https://api.test/uploads/food.webp" },
    ];
    // The older-server picture is an AssetImage, which reads the query client.
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <CategoryReorderList orgId="org-1" categories={rows as never} />
      </QueryClientProvider>,
    );
    expect(screen.getByTestId("category-picture-art").style.maskImage).toContain("/category-images/drinks.svg");
    expect(container.querySelector('img[src="https://api.test/uploads/food.webp"]')).not.toBeNull();
  });

  it("shows an empty state with no categories", () => {
    render(<CategoryReorderList orgId="org-1" categories={[]} />);
    expect(screen.getByText("No categories yet")).toBeInTheDocument();
  });
});
