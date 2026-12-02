// The crew's idle life (components/crew, kit/CrewMoment.astro), with motion allowed only:
// they blink and wave at their own uneven pace, follow the pointer with their eyes (or glance
// about on a phone), hop when pointed at or tapped, and the joyful ones jump as they arrive;
// a badge falls in on its lanyard and swings like a pendulum, and can be held and let go.
// The moves themselves are CSS (styles/sections/crew.css), set off by the flags put here;
// the physics is lib/pendulum.ts and the eyes lib/eyes.ts. All of it only while on screen:
// nothing spends a frame out of sight. Without this script everyone simply stands there.
import { stepSwing, atRest, angleTo, HANGING, type Swing } from "@/lib/pendulum";
import { gaze, pupilTransform } from "@/lib/eyes";
import { onFrame, nextFrame } from "./ticker";
import { watchScreen, whenSeen } from "./seen";

const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Set a flag for a while (a blink, a wave, a hop), then clear it. */
const flash = (el: Element, attr: string, ms: number) => {
  el.setAttribute(attr, "");
  window.setTimeout(() => el.removeAttribute(attr), ms);
};

export function initCrew(doc: Document, beats: { wave: number; hop: number }): void {
  const figures = Array.from(doc.querySelectorAll<SVGSVGElement>("svg[data-crew]"));
  const seen = new Set<Element>();
  const live = (el: Element) => seen.has(el) && !doc.hidden;

  figures.forEach((f, i) => {
    watchScreen(f, (on) => {
      f.toggleAttribute("data-live", on);
      if (on) seen.add(f);
      else seen.delete(f);
    });
    const blink = () => {
      if (live(f)) {
        flash(f, "data-blink", 130);
        if (Math.random() < 0.25) window.setTimeout(() => flash(f, "data-blink", 120), 260);
      }
      window.setTimeout(blink, rand(2600, 6200));
    };
    window.setTimeout(blink, rand(900, 3000));
    // A wave soon after it arrives (staggered, so two never wave in step), then idly.
    const wave = () => {
      if (live(f)) flash(f, "data-wave", beats.wave);
      window.setTimeout(wave, rand(6500, 12000));
    };
    window.setTimeout(wave, 1600 + i * 900);
    // Pointed at or tapped: a hop, a big smile and a wave.
    const cheer = () => {
      if (f.hasAttribute("data-cheer")) return;
      flash(f, "data-cheer", beats.hop);
      flash(f, "data-wave", beats.wave);
    };
    const host = f.closest("[data-crew-host]") ?? f;
    host.addEventListener("pointerenter", (e) => void ((e as PointerEvent).pointerType === "mouse" && cheer()));
    host.addEventListener("click", cheer);
    if (f.hasAttribute("data-joy")) whenSeen(f, () => window.setTimeout(cheer, 500 + i * 170));
  });

  // Eyes: they follow a mouse (once a frame at most); on touch screens they glance about.
  const pupils = figures.map((f) => ({ f, els: Array.from(f.querySelectorAll<SVGGElement>(".crew-pupil")) }));
  const look = (els: SVGGElement[], dx: number, dy: number) => els.forEach((el) => void (el.style.transform = pupilTransform(dx, dy)));
  let pointer = { x: 0, y: 0 };
  const follow = nextFrame(() => {
    for (const { f, els } of pupils) {
      if (!seen.has(f)) continue;
      const g = gaze(pointer, f.getBoundingClientRect());
      look(els, g.dx, g.dy);
    }
  });
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { pointer = { x: e.clientX, y: e.clientY }; follow(); } }, { passive: true });
    doc.addEventListener("mouseout", (e) => void (!e.relatedTarget && pupils.forEach(({ els }) => look(els, 0, 0))));
  } else if (pupils.length) {
    const glance = () => {
      for (const { f, els } of pupils) {
        if (!live(f) || Math.random() < 0.4) continue;
        const a = rand(0, Math.PI * 2);
        look(els, Math.cos(a), Math.sin(a) * 0.7);
        window.setTimeout(() => look(els, 0, 0), rand(700, 1400));
      }
      window.setTimeout(glance, rand(2500, 4500));
    };
    window.setTimeout(glance, 2000);
  }

  // Badges: a fall, then a pendulum; a breeze, a passing mouse or a hand keep it swinging.
  for (const wrap of doc.querySelectorAll<HTMLElement>("[data-swing]")) {
    const badge = wrap.querySelector<HTMLElement>(".crew-badge");
    if (!badge) continue;
    let swing: Swing = HANGING;
    let held = false;
    let landed = false;
    let stop: (() => void) | null = null;
    const draw = () => void (badge.style.transform = atRest(swing) && !held ? "" : `translateY(${swing.y.toFixed(1)}px) rotate(${swing.a.toFixed(3)}deg)`);
    const run = () => {
      stop ??= onFrame((dt) => {
        const wasFalling = swing.falling;
        swing = stepSwing(swing, dt, held);
        if (wasFalling && !swing.falling) {
          landed = true;
          wrap.setAttribute("data-settled", "");
          swing = { ...swing, v: swing.v + (Math.random() < 0.5 ? 62 : -62) }; // the landing sets it swinging
        }
        draw();
        if ((atRest(swing) && !held) || !live(wrap)) {
          stop?.();
          stop = null;
        }
      });
    };
    const kick = (dv: number) => {
      swing = { ...swing, v: swing.v + dv };
      run();
    };
    watchScreen(wrap, (on) => {
      if (on) seen.add(wrap);
      else seen.delete(wrap);
      if (on && !atRest(swing)) run();
    });
    // It waits above the screen and falls in the moment it is seen.
    badge.style.transform = "translateY(-130vh)";
    whenSeen(wrap, () => {
      seen.add(wrap);
      swing = { ...HANGING, y: -(wrap.getBoundingClientRect().bottom + 60), falling: true };
      run();
    }, "0px");
    const breeze = () => {
      if (landed && live(wrap) && !held && Math.abs(swing.a) < 1) kick(rand(14, 26) * (Math.random() < 0.5 ? -1 : 1));
      window.setTimeout(breeze, rand(3200, 6000));
    };
    window.setTimeout(breeze, 4500);
    wrap.addEventListener("pointerenter", (e) => void (e.pointerType === "mouse" && landed && !held && kick(rand(30, 40) * (Math.random() < 0.5 ? -1 : 1))));
    // Hold it: the card follows the pointer about the lanyard's top; let go and it swings.
    badge.addEventListener("pointerdown", (e) => {
      if (!landed) return;
      held = true;
      wrap.setAttribute("data-held", "");
      badge.setPointerCapture(e.pointerId);
      const r = badge.getBoundingClientRect();
      const lanyard = parseFloat(getComputedStyle(wrap).getPropertyValue("--lanyard")) * parseFloat(getComputedStyle(doc.documentElement).fontSize) || 100;
      const top = { x: r.left + r.width / 2, y: r.top - lanyard };
      let before = { a: swing.a, t: performance.now() };
      const move = (m: PointerEvent) => {
        const a = angleTo(top.x, top.y, m.clientX, m.clientY);
        const now = performance.now();
        swing = { ...swing, a, v: ((a - before.a) / Math.max(1, now - before.t)) * 1000 };
        before = { a, t: now };
      };
      const up = () => {
        held = false;
        wrap.removeAttribute("data-held");
        badge.removeEventListener("pointermove", move);
        swing = { ...swing, v: Math.max(-110, Math.min(110, swing.v)) };
        run();
      };
      badge.addEventListener("pointermove", move);
      badge.addEventListener("pointerup", up, { once: true });
      badge.addEventListener("pointercancel", up, { once: true });
      run();
    });
  }
}
