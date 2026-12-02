// The price list: the package under it follows the pick: its name, its price and its
// WhatsApp message, there and on the phones' sticky bar. Each option carries its own words
// (data-name, data-price, data-href, written by the page), so nothing is computed here.
// Without this script the page still opens on its package.
export function initPricing(doc: Document = document): void {
  const list = doc.querySelector<HTMLElement>("[data-price-list]");
  if (!list) return;
  const name = doc.querySelector<HTMLElement>("[data-pick-name]");
  const price = doc.querySelector<HTMLElement>("[data-pick-price]");
  const cta = doc.querySelector<HTMLAnchorElement>("[data-pick-cta]");
  const sticky = doc.querySelector<HTMLAnchorElement>("[data-sticky] a");
  const stickyLabel = sticky?.querySelector<HTMLElement>("[data-sticky-label]");
  const show = (input: HTMLInputElement | null) => {
    const d = input?.dataset;
    if (!d?.href) return;
    if (name) name.textContent = d.name ?? "";
    if (price) price.textContent = d.price ?? "";
    if (cta) cta.href = d.href;
    if (sticky) sticky.href = d.href;
    if (stickyLabel) stickyLabel.textContent = d.name ?? "";
  };
  show(list.querySelector<HTMLInputElement>("input:checked"));
  list.addEventListener("change", (e) => show(e.target as HTMLInputElement));
}
