// Every page's script (layout/BaseLayout.astro): it starts each behaviour the page has.
// The interface (sheets, menu, header, sticky bar, the price list's pick, campaign tags,
// prefetch, the strips of screens, the jump nav, the ledger's beams) always; what moves
// (arrivals, counts, the walkthrough, the crew) only with motion allowed. Each behaviour is
// a small binding over pure logic in src/lib, so the page is complete and still without any
// of it: no JavaScript and reduced motion show everything.
import { initDialogs } from "./dialogs";
import { initScroll } from "./scroll";
import { initSticky } from "./sticky";
import { initPricing } from "./pricing";
import { initCampaign } from "./campaign";
import { initPrefetch } from "./prefetch";
import { initGallery } from "./gallery";
import { initSpy } from "./spy";
import { initBeams } from "./beams";
import { initReveal } from "./reveal";
import { initCounts } from "./count";
import { initWalkthrough } from "./walkthrough";
import { initCrew } from "./crew";
import { initMetaPixel } from "./meta-pixel";
import { initOffline } from "./offline";
import { readTokens } from "./tokens";

const motion = document.documentElement.classList.contains("motion");
// iOS Safari applies :active (the press feedback) only where a touch listener is.
document.addEventListener("touchstart", () => {}, { passive: true });

initDialogs();
initScroll();
initSticky();
initPricing();
initCampaign();
initPrefetch();
for (const box of document.querySelectorAll<HTMLElement>("[data-gallery]")) initGallery(box, motion);
for (const nav of document.querySelectorAll<HTMLElement>("[data-spy]")) initSpy(nav);
for (const box of document.querySelectorAll<HTMLElement>("[data-beams]")) initBeams(box, motion);

if (motion) {
  const tokens = readTokens();
  initReveal(document, { step: tokens["--stagger"], cap: tokens["--stagger-cap"] });
  initCounts(document, tokens["--dur-count"]);
  for (const box of document.querySelectorAll<HTMLElement>("[data-walkthrough]")) initWalkthrough(box);
  if (document.querySelector("[data-crew], [data-swing]")) initCrew(document, { wave: tokens["--dur-wave"] * 1000, hop: tokens["--dur-hop"] * 1000 });
}

initMetaPixel();
initOffline();
