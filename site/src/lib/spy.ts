/**
 * Which section a long page is on, for its jump nav: the last one whose top has passed a
 * line under the header. `top` is each section's distance from the top of the screen. Pure.
 */
export function activeSection(tops: readonly { id: string; top: number }[], line: number): string | null {
  let best: { id: string; top: number } | null = null;
  for (const s of tops) if (s.top <= line && (!best || s.top > best.top)) best = s;
  return best?.id ?? null;
}
