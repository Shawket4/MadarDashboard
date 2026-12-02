// A strip of screens (media/Gallery.astro): the strip scrolls by itself (the browser's own
// scrolling, with snap points); this adds its buttons, its count and its dots, and keeps
// them in step with where the strip is (the arithmetic: lib/carousel.ts).
import { nearest, stepIndex, edges, counterText } from "@/lib/carousel";
import { nextFrame } from "./ticker";

export function initGallery(box: HTMLElement, motion: boolean): void {
  const track = box.querySelector<HTMLElement>("[data-gallery-track]");
  const bar = box.querySelector<HTMLElement>("[data-gallery-bar]");
  const items = Array.from(box.querySelectorAll<HTMLElement>("[data-gallery-item]"));
  if (!track || !bar || items.length < 2) return;
  const count = bar.querySelector<HTMLElement>("[data-gallery-count]");
  const dots = Array.from(bar.querySelectorAll<HTMLElement>("[data-gallery-dot]"));
  const prev = bar.querySelector<HTMLButtonElement>("[data-gallery-prev]");
  const next = bar.querySelector<HTMLButtonElement>("[data-gallery-next]");
  let index = 0;

  /** The screen whose middle is nearest the strip's middle: the same rule left to right or right to left. */
  const current = () => {
    const frame = track.getBoundingClientRect();
    return nearest(items.map((el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; }), frame.left + frame.width / 2);
  };
  const paint = () => {
    index = current();
    const { atStart, atEnd } = edges(index, items.length);
    if (count) count.textContent = counterText(index, items.length);
    dots.forEach((d, i) => d.toggleAttribute("data-on", i === index));
    if (prev) prev.disabled = atStart;
    if (next) next.disabled = atEnd;
  };
  const go = (delta: number) => items[stepIndex(index, delta, items.length)]?.scrollIntoView({ behavior: motion ? "smooth" : "auto", inline: "center", block: "nearest" });

  prev?.addEventListener("click", () => go(-1));
  next?.addEventListener("click", () => go(1));
  track.addEventListener("scroll", nextFrame(paint), { passive: true });
  bar.hidden = false;
  paint();
}
