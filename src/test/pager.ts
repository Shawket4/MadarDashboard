/**
 * Drive the shared pager (`components/app/pager`) as a person does: pick rows
 * per page, press a page, type into "Go to page".
 */
import { fireEvent, screen, within } from "@testing-library/react";

/** jsdom lacks what Radix Select calls on open; call once per test file. */
export function stubSelectDom(): void {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
}

/** The pager (the only one on screen, or the one inside `within`). */
export const pager = (root: HTMLElement = document.body): HTMLElement =>
  within(root).getByRole("navigation", { name: /Pagination|التنقل بين الصفحات/ });

/** Pick rows per page from the pager's picker. */
export async function pickPageSize(size: number, root?: HTMLElement): Promise<void> {
  const trigger = within(pager(root)).getByRole("combobox", { name: /Rows per page|عدد الصفوف في الصفحة/ });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: String(size) }));
}

/** Type into "Go to page" and press Enter. */
export function goTo(typed: string, root?: HTMLElement): void {
  const box = within(pager(root)).getByRole("textbox", { name: /Go to page|انتقل إلى صفحة/ });
  fireEvent.change(box, { target: { value: typed } });
  fireEvent.submit(box.closest("form")!);
}

/** The pager's text with the direction marks around its figures dropped. */
export const pagerText = (root?: HTMLElement): string => (pager(root).textContent ?? "").replace(/[⁦⁩]/g, "");
