// What scrolls in arrives (styles/motion.css, "Scrolling in"). The page is complete as
// rendered; this marks what is still below the screen .pre (so nobody sees it hidden) and
// .in as it arrives, each a step after the one before it in its group (--d; the
// arithmetic: lib/math.ts). What is on screen when it runs is left exactly as it is.
// Never under reduced motion; and if this script never runs, nothing was ever hidden.
import { staggerDelays } from "@/lib/math";
import { whenSeen } from "./seen";

export interface RevealOptions {
  /** Seconds between two things arriving together, and the longest a group takes. */
  step: number;
  cap: number;
}

export function initReveal(root: ParentNode, { step, cap }: RevealOptions, viewport: number = window.innerHeight): number {
  const waiting = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]")).filter((el) => el.getBoundingClientRect().top >= viewport);
  // Each group's own count: its members rise one after another; the loose ones on their own.
  const groups = new Map<Element | null, HTMLElement[]>();
  for (const el of waiting) {
    el.classList.add("pre");
    const group = el.closest("[data-reveal-group]");
    groups.set(group, [...(groups.get(group) ?? []), el]);
  }
  for (const [group, members] of groups) {
    const delays = group ? staggerDelays(members.length, step, cap) : members.map(() => 0);
    members.forEach((el, i) => {
      el.style.setProperty("--d", `${(delays[i] ?? 0).toFixed(3)}s`);
      whenSeen(el, () => {
        el.classList.remove("pre");
        el.classList.add("in");
      });
    });
  }
  return waiting.length;
}
