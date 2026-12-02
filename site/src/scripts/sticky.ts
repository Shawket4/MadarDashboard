// The phones' sticky call to action: shown once the first screen has gone, never from the
// closing band down, never while a page's own call to action is on screen (lib/sticky.ts).
import { stickyVisible } from "@/lib/sticky";
import { watchScreen } from "./seen";

export function initSticky(doc: Document = document): void {
  const bar = doc.querySelector<HTMLElement>("[data-sticky]");
  if (!bar) return;
  const facts = { heroVisible: true, closingReached: false, ownActionVisible: false };
  const paint = () => void (bar.dataset.visible = String(stickyVisible(facts)));
  const hero = doc.querySelector("main > section, main > :first-child");
  const closing = doc.getElementById("closing");
  if (hero) watchScreen(hero, (on) => { facts.heroVisible = on; paint(); });
  if (closing) watchScreen(closing, (_, above) => { facts.closingReached = above; paint(); });
  const showing = new Set<Element>();
  for (const own of doc.querySelectorAll("[data-hides-sticky]")) {
    watchScreen(own, (on) => {
      if (on) showing.add(own);
      else showing.delete(own);
      facts.ownActionVisible = showing.size > 0;
      paint();
    });
  }
}
