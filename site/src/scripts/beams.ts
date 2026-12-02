// The "one ledger" diagram (kit/LedgerBeams.astro): a curve from each input to the ledger
// and from the ledger to each output, measured from where the nodes sit (again whenever the
// layout changes), and, with motion, a light travelling along each one while the diagram is
// on screen. The geometry: lib/beams.ts.
import { BEAMS, beamPath, centreIn, lightBand, type Point } from "@/lib/beams";
import { onFrame } from "./ticker";
import { watchScreen } from "./seen";

const SVG = "http://www.w3.org/2000/svg";
let uid = 0;
function svg<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function initBeams(box: HTMLElement, motion: boolean): void {
  const canvas = box.querySelector<SVGSVGElement>("[data-beams-svg]");
  if (!canvas) return;
  const node = (key: string) => box.querySelector<HTMLElement>(`[data-beam="${key}"]`);
  const defs = svg("defs", {});
  canvas.append(defs);
  const lines = BEAMS.flatMap((beam, i) => {
    const from = node(beam.from);
    const to = node(beam.to);
    if (!from || !to) return [];
    const id = `beam-${++uid}`;
    const gradient = svg("linearGradient", { id, gradientUnits: "userSpaceOnUse" });
    for (const [offset, opacity] of [[0, 0], [0.08, 1], [0.4, 1], [1, 0]] as const) gradient.append(svg("stop", { offset, "stop-color": "#2E94A6", "stop-opacity": opacity }));
    defs.append(gradient);
    const base = svg("path", { fill: "none", stroke: "#14181E", "stroke-opacity": 0.18, "stroke-width": 1.5, "stroke-linecap": "round" });
    const light = svg("path", { fill: "none", stroke: `url(#${id})`, "stroke-width": 2, "stroke-linecap": "round", opacity: 0 });
    canvas.append(base, light);
    return [{ ...beam, from, to, gradient, base, light, a: { x: 0, y: 0 } as Point, b: { x: 0, y: 0 } as Point, t: -0.2 - i * 0.12 }];
  });

  const layout = () => {
    const frame = box.getBoundingClientRect();
    canvas.setAttribute("viewBox", `0 0 ${frame.width} ${frame.height}`);
    for (const line of lines) {
      line.a = centreIn(line.from.getBoundingClientRect(), frame);
      line.b = centreIn(line.to.getBoundingClientRect(), frame);
      const d = beamPath(line.a, line.b, line.lane);
      line.base.setAttribute("d", d);
      line.light.setAttribute("d", d);
    }
  };
  if ("ResizeObserver" in window) new ResizeObserver(layout).observe(box);
  layout();
  if (!motion) return;

  // The light: a band that runs each beam from its start to its end, then again.
  let stop: (() => void) | null = null;
  const frame = (dt: number) => {
    for (const line of lines) {
      line.t += dt / (3.4 + line.lane * 0.3);
      if (line.t > 1.3) line.t = -0.2;
      const band = lightBand(line.a, line.b, line.t);
      for (const [k, v] of Object.entries(band)) line.gradient.setAttribute(k, v.toFixed(1));
      line.light.setAttribute("opacity", line.t > 0 ? "1" : "0");
    }
  };
  watchScreen(box, (on) => {
    if (on && !stop) stop = onFrame(frame);
    else if (!on && stop) {
      stop();
      stop = null;
    }
  });
}
