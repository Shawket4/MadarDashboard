// What the bindings' tests share: a page from a string, a clock they step by hand, and an
// IntersectionObserver they fire by hand (happy-dom has neither a layout nor a screen).
import { vi } from "vitest";

export function page(html: string): Document {
  document.documentElement.className = "";
  document.head.innerHTML = "";
  document.body.innerHTML = html;
  return document;
}

/** A hand-stepped requestAnimationFrame. `step(ms)` runs the frames that were asked for. */
export function fakeFrames() {
  let queue: FrameRequestCallback[] = [];
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => queue.push(cb));
  return {
    step(ms = 16) {
      now += ms;
      const run = queue;
      queue = [];
      for (const cb of run) cb(now);
    },
    pending: () => queue.length,
  };
}

type Entry = { target: Element; isIntersecting: boolean; boundingClientRect: { top: number; bottom: number } };
/** A hand-fired IntersectionObserver. `see(el, on)` tells whoever watches `el`. */
export function fakeObserver() {
  const all: { cb: (entries: Entry[]) => void; els: Set<Element> }[] = [];
  class Fake {
    private self: (typeof all)[number];
    constructor(cb: (entries: Entry[]) => void) {
      this.self = { cb, els: new Set() };
      all.push(this.self);
    }
    observe(el: Element) { this.self.els.add(el); }
    unobserve(el: Element) { this.self.els.delete(el); }
    disconnect() { this.self.els.clear(); }
  }
  vi.stubGlobal("IntersectionObserver", Fake);
  return {
    see(el: Element, on: boolean, rect = { top: on ? 100 : 2000, bottom: on ? 300 : 2200 }) {
      for (const o of [...all]) if (o.els.has(el)) o.cb([{ target: el, isIntersecting: on, boundingClientRect: rect }]);
    },
    watched: (el: Element) => all.some((o) => o.els.has(el)),
  };
}

/** Puts an element at a place on the (imaginary) screen. */
export function place(el: Element, rect: Partial<DOMRect>): void {
  (el as HTMLElement).getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}), ...rect }) as DOMRect;
}
