// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, fakeObserver, fakeFrames, place } from "./helpers";
import { initReveal } from "@/scripts/reveal";
import { initCounts } from "@/scripts/count";
import { initGallery } from "@/scripts/gallery";
import { initWalkthrough, BEATS } from "@/scripts/walkthrough";
import { readTokens, TOKEN_NAMES } from "@/scripts/tokens";
import { HOLD_MS } from "@/lib/stepper";

afterEach(() => vi.unstubAllGlobals());

describe("what scrolls in", () => {
  it("leaves what is on screen alone, and holds back only what is below it", () => {
    const io = fakeObserver();
    const doc = page(`<p id="top" data-reveal>on screen</p><ul data-reveal-group><li id="a" data-reveal>a</li><li id="b" data-reveal>b</li><li id="c" data-reveal>c</li></ul><p id="loose" data-reveal>loose</p>`);
    const [top, a, b, c, loose] = ["top", "a", "b", "c", "loose"].map((id) => doc.getElementById(id)!);
    place(top!, { top: 200 });
    for (const el of [a, b, c, loose]) place(el!, { top: 1500 });
    expect(initReveal(doc, { step: 0.07, cap: 0.35 }, 900)).toBe(4);
    expect(top!.classList.contains("pre")).toBe(false);
    expect([a, b, c].map((el) => el!.classList.contains("pre"))).toEqual([true, true, true]);
    // A group's members arrive a step apart; a loose one at once.
    expect([a, b, c, loose].map((el) => el!.style.getPropertyValue("--d"))).toEqual(["0.000s", "0.070s", "0.140s", "0.000s"]);
    io.see(b!, true);
    expect(b!.classList.contains("in")).toBe(true);
    expect(b!.classList.contains("pre")).toBe(false);
    expect(a!.classList.contains("pre")).toBe(true);
  });
  it("shows at once what the page has already scrolled past", () => {
    const io = fakeObserver();
    const doc = page(`<p id="x" data-reveal>x</p>`);
    const x = doc.getElementById("x")!;
    place(x, { top: 5000 });
    initReveal(doc, { step: 0.07, cap: 0.35 }, 900);
    io.see(x, false, { top: -400, bottom: -300 });
    expect(x.classList.contains("in")).toBe(true);
  });
});

describe("figures", () => {
  it("count from zero to exactly their value, once seen", () => {
    const io = fakeObserver();
    const frames = fakeFrames();
    const doc = page(`<span id="n" data-count="190" data-decimals="2" data-delay="0">190.00</span>`);
    const n = doc.getElementById("n")!;
    initCounts(doc, 1);
    expect(n.textContent).toBe("190.00"); // as rendered until it is seen
    io.see(n, true);
    expect(n.textContent).toBe("0.00");
    frames.step(16);
    frames.step(300);
    const mid = Number(n.textContent);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(190);
    for (let i = 0; i < 30; i++) frames.step(100);
    expect(n.textContent).toBe("190.00");
    expect(frames.pending()).toBe(0); // the clock stops when nothing counts
  });
  it("a clock already on screen stays as it reads", () => {
    fakeObserver();
    fakeFrames();
    const doc = page(`<span id="c" data-clock="07:00">07:00</span>`);
    place(doc.getElementById("c")!, { top: 100 });
    initCounts(doc, 1);
    expect(doc.getElementById("c")!.textContent).toBe("07:00");
  });
});

describe("a strip of screens", () => {
  const strip = () => {
    const doc = page(`<div data-gallery><ul data-gallery-track><li data-gallery-item>1</li><li data-gallery-item>2</li><li data-gallery-item>3</li></ul>
      <div data-gallery-bar hidden><span data-gallery-count></span><i data-gallery-dot></i><i data-gallery-dot></i><i data-gallery-dot></i><button data-gallery-prev>p</button><button data-gallery-next>n</button></div></div>`);
    const box = doc.querySelector<HTMLElement>("[data-gallery]")!;
    const items = [...doc.querySelectorAll<HTMLElement>("[data-gallery-item]")];
    place(doc.querySelector("[data-gallery-track]")!, { left: 0, width: 400 });
    const at = (first: number) => items.forEach((el, i) => place(el, { left: first + i * 320, width: 300 }));
    items.forEach((el) => (el.scrollIntoView = vi.fn()));
    return { doc, box, items, at };
  };
  it("shows its controls, counts, and stops at the ends", () => {
    fakeFrames();
    const { doc, box, at } = strip();
    at(50);
    initGallery(box, true);
    expect(doc.querySelector<HTMLElement>("[data-gallery-bar]")!.hidden).toBe(false);
    expect(doc.querySelector("[data-gallery-count]")!.textContent).toBe("01 / 03");
    expect(doc.querySelector<HTMLButtonElement>("[data-gallery-prev]")!.disabled).toBe(true);
    expect(doc.querySelector<HTMLButtonElement>("[data-gallery-next]")!.disabled).toBe(false);
    expect([...doc.querySelectorAll("[data-gallery-dot]")].map((d) => d.hasAttribute("data-on"))).toEqual([true, false, false]);
  });
  it("the next button brings the next screen to the middle; the strip's own scroll moves the count", () => {
    const frames = fakeFrames();
    const { doc, box, items, at } = strip();
    at(50);
    initGallery(box, false);
    doc.querySelector<HTMLButtonElement>("[data-gallery-next]")!.click();
    expect(items[1]!.scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", inline: "center", block: "nearest" });
    at(-590); // the strip has scrolled to its last screen
    doc.querySelector("[data-gallery-track]")!.dispatchEvent(new Event("scroll"));
    frames.step();
    expect(doc.querySelector("[data-gallery-count]")!.textContent).toBe("03 / 03");
    expect(doc.querySelector<HTMLButtonElement>("[data-gallery-next]")!.disabled).toBe(true);
  });
  it("one screen needs no controls", () => {
    const doc = page(`<div data-gallery><ul data-gallery-track><li data-gallery-item>1</li></ul></div>`);
    expect(() => initGallery(doc.querySelector<HTMLElement>("[data-gallery]")!, true)).not.toThrow();
  });
});

describe("the walkthrough", () => {
  const scene = () => {
    const doc = page(`<div data-walkthrough><ol>${[0, 1, 2, 3, 4].map((i) => `<li data-walk-step><a href="/x/" id="link${i}">link</a><span id="step${i}">step</span></li>`).join("")}</ol>
      <div data-stage data-step="4"></div>
      <div data-walk-controls hidden><button data-walk-toggle data-pause="Pause" data-play="Play"></button>${[0, 1, 2, 3, 4].map((i) => `<button data-walk-go="${i}"></button>`).join("")}</div></div>`);
    return { doc, box: doc.querySelector<HTMLElement>("[data-walkthrough]")!, stage: doc.querySelector<HTMLElement>("[data-stage]")! };
  };
  it("starts on its first step, shows its stepper, and waits to be seen", () => {
    fakeObserver();
    const frames = fakeFrames();
    const { doc, box, stage } = scene();
    initWalkthrough(box);
    expect(stage.dataset.step).toBe("0");
    expect(doc.querySelector<HTMLElement>("[data-walk-controls]")!.hidden).toBe(false);
    expect(frames.pending()).toBe(0);
  });
  it("plays its steps while on screen, holds the last, and starts again", () => {
    const io = fakeObserver();
    const frames = fakeFrames();
    const { doc, box, stage } = scene();
    initWalkthrough(box);
    io.see(stage, true);
    const play = (ms: number) => { for (let t = 0; t < ms; t += 100) frames.step(100); };
    frames.step(16);
    play(BEATS[0] + 100);
    expect(stage.dataset.step).toBe("1");
    expect(doc.querySelectorAll("[data-walk-step]")[1]!.hasAttribute("data-active")).toBe(true);
    expect(doc.querySelector('[data-walk-go="1"]')!.getAttribute("aria-current")).toBe("step");
    play(BEATS[1] + BEATS[2] + BEATS[3] + 300);
    expect(stage.dataset.step).toBe("4");
    play(BEATS[4] + HOLD_MS + 300);
    expect(stage.dataset.step).toBe("0");
    io.see(stage, false);
    frames.step(100);
    expect(frames.pending()).toBe(0); // off screen, the clock stops
  });
  it("a picked step is held and the button says Play; the button starts the loop again", () => {
    const io = fakeObserver();
    const frames = fakeFrames();
    const { doc, box, stage } = scene();
    initWalkthrough(box);
    io.see(stage, true);
    doc.querySelector<HTMLButtonElement>('[data-walk-go="3"]')!.click();
    expect(stage.dataset.step).toBe("3");
    const toggle = doc.querySelector<HTMLButtonElement>("[data-walk-toggle]")!;
    expect(toggle.getAttribute("aria-label")).toBe("Play");
    for (let i = 0; i < 100; i++) frames.step(100);
    expect(stage.dataset.step).toBe("3");
    toggle.click();
    expect(toggle.getAttribute("aria-label")).toBe("Pause");
    frames.step(16);
    for (let t = 0; t < BEATS[3] + 200; t += 100) frames.step(100);
    expect(stage.dataset.step).toBe("4");
  });
  it("a step in the list picks it, but its link is a link", () => {
    fakeObserver();
    fakeFrames();
    const { doc, box, stage } = scene();
    initWalkthrough(box);
    doc.getElementById("step2")!.click();
    expect(stage.dataset.step).toBe("2");
    doc.getElementById("link4")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(stage.dataset.step).toBe("2");
  });
});

describe("the motion tokens", () => {
  it("are read from the page's styles, in seconds", () => {
    const style = { getPropertyValue: (name: string) => ({ "--stagger": " 70ms", "--stagger-cap": "350ms", "--dur-count": "1.8s", "--dur-wave": "1.7s" })[name] ?? "" };
    const tokens = readTokens(style);
    expect(tokens["--stagger"]).toBeCloseTo(0.07, 10);
    expect(tokens["--dur-count"]).toBe(1.8);
    expect(tokens["--dur-hop"]).toBe(0); // a missing token: at once, never wrongly
    expect(Object.keys(tokens)).toEqual([...TOKEN_NAMES]);
  });
});
