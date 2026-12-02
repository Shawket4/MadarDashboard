// The features page's jump nav follows the page: the area on screen is marked in it
// (aria-current), and its chip is brought into view in the row (which scrolls sideways on a
// phone). Which area that is: lib/spy.ts.
import { activeSection } from "@/lib/spy";
import { nextFrame } from "./ticker";

export function initSpy(nav: HTMLElement, doc: Document = document, win: Window = window): void {
  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("[data-spy-link]"));
  const sections = links.map((a) => doc.getElementById(a.dataset.spyLink ?? "")).filter((el): el is HTMLElement => el !== null);
  let current: string | null = null;
  const paint = () => {
    // The line sits under the header and the nav itself.
    const line = nav.getBoundingClientRect().bottom + 24;
    const id = activeSection(sections.map((el) => ({ id: el.id, top: el.getBoundingClientRect().top })), line);
    if (id === current) return;
    current = id;
    for (const a of links) {
      if (a.dataset.spyLink === id) {
        a.setAttribute("aria-current", "true");
        const row = a.closest<HTMLElement>(".jump-row");
        if (row) row.scrollTo({ left: a.offsetLeft - row.clientWidth / 2 + a.offsetWidth / 2, behavior: "auto" });
      } else a.removeAttribute("aria-current");
    }
  };
  win.addEventListener("scroll", nextFrame(paint), { passive: true });
  paint();
}
