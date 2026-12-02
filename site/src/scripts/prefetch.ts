// A page is fetched ahead as soon as a visitor shows they are heading for it: the pointer
// over its link, a finger down on it, the keyboard on it. Each page once; not at all for a
// visitor saving data. Which links count: lib/prefetch.ts.
import { prefetchTarget } from "@/lib/prefetch";

export function initPrefetch(doc: Document = document, here: string = location.href): void {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  const done = new Set<string>();
  const hint = (e: Event) => {
    const link = (e.target as Element | null)?.closest?.("a[href]");
    if (!link) return;
    const target = prefetchTarget(link.getAttribute("href") ?? "", here);
    if (!target || done.has(target)) return;
    done.add(target);
    const tag = doc.createElement("link");
    tag.rel = "prefetch";
    tag.href = target;
    doc.head.append(tag);
  };
  for (const type of ["pointerover", "touchstart", "focusin"]) doc.addEventListener(type, hint, { passive: true });
}
