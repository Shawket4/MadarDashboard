// What follows the page's scroll: the header turns solid once the page moves, and its
// progress line fills (--progress). One passive listener, one write a frame.
import { progress } from "@/lib/math";
import { nextFrame } from "./ticker";

/** Past this many px the header is a solid bar. */
const SOLID_AFTER = 24;

export function initScroll(doc: Document = document, win: Window = window): () => void {
  const header = doc.querySelector<HTMLElement>("[data-header]");
  const paint = () => {
    const max = doc.documentElement.scrollHeight - win.innerHeight;
    if (header) {
      header.dataset.solid = String(win.scrollY > SOLID_AFTER);
      header.style.setProperty("--progress", progress(win.scrollY, 0, Math.max(1, max)).toFixed(4));
    }
  };
  const later = nextFrame(paint);
  paint();
  win.addEventListener("scroll", later, { passive: true });
  win.addEventListener("resize", later, { passive: true });
  return paint;
}
