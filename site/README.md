# Madar marketing site (get.madar-pos.cloud)

Astro, prerendered to static HTML, in English (`/en/…`) and Arabic (`/ar/…`, RTL); the Free
page is `/free/<lang>/`. No framework and no motion library: every component is an Astro
component, every behaviour a small plain-TypeScript script over pure, unit-tested logic.
Rewritten from scratch in December 2026 (the logic, the layout, the tests); the brand marks,
the IBM Plex families, the crew's artwork, the screenshots and the copy's meaning carried over.

## Run it

```bash
cd site
npm ci
npm run dev        # http://localhost:5184/en/
npm test           # unit tests (vitest): src/lib and the bindings in src/scripts
npm run check      # astro check, the service worker's types, the site's own lint
npm run build      # → site/dist
npm run verify     # the build's own checks on dist/ (no browser)
npm run preview    # the build at http://localhost:5194/en/, service worker and all
npm run serve      # the build as the get vhost serves it (redirects, Markdown, a real 404)
npm run walk       # the browser walk (needs Chrome and a running site; see "Checks")
```

Node 22.18 or newer (scripts import `.ts` directly). From the repo root, `npm run dev:get` and
`npm run build:get` do the same.

## The Free plan's switch: `PUBLIC_SHOW_FREE`

One build-time variable shows the Free plan or hides it completely.

| Value | The site |
|---|---|
| not set, or `true` | Madar Free is shown: `/free/`, `/free/en/`, `/free/ar/`, its links, its copy |
| `false` | It is hidden, in both languages: the Free pages are **not built**; no header, footer, hero, pricing, features or FAQ link or mention of the Free plan; the Foodics walkthrough (it starts with the free sign-up) and every sign-up link are gone; Rewards by Madar is described without naming Free; nothing of it is in the sitemap, hreflang, JSON-LD, the share cards, `llms.txt`, the Markdown copies or the offline archive |
| anything else | the build stops and says so |

- **Read in one module**, `src/lib/flags.ts` (`SHOW_FREE`, `whenFree(shown, hidden)`), from the
  build's environment: `PUBLIC_SHOW_FREE=false npm run build`. Not from a `.env` file.
- **Set for production** in `.github/workflows/deploy.yml`, on the step that builds the site
  (`PUBLIC_SHOW_FREE: "true"`).
- **Hidden, the old Free addresses answer 404** with the site's 404 page (the pages are not in
  the build; nginx's `/en/free/` → `/free/en/` hop then lands on it too). No vhost change.
- "First month on us" is the paid plans' and stays in both modes. So do the crew where they
  are not about Free (the FAQ, the 404, the Rewards page).
- **What counts as Free copy** is listed once, `src/lib/free-markers.ts`: the copy keys that
  are Free's own (`FREE_KEYS`) and the phrases and addresses that mean it (`freeLeaks`). A
  new line that names the Free plan must live under a Free key (and be rendered only behind
  `SHOW_FREE`) or have a second wording (`whenFree`); `npm test` fails otherwise, and
  `npm run verify` fails if a hidden build still names Free anywhere.
- Verify **both** modes before a release: build and verify with the variable unset, then
  again with `PUBLIC_SHOW_FREE=false` (verify must be given the value the build had).

## Rules

- **No React, no islands, no UI framework, no motion library.** Runtime dependencies are
  Astro, its sitemap integration, Tailwind, sharp (images) and the three Fontsource families.
  Add none without a reason. `npm run check` fails on an import of one.
- **CSP is `script-src 'self'`:** no inline `<script>` (JSON-LD aside), no `on*=`. Astro inlines
  a page script under 4 KB, which the CSP would silently block: `astro.config.mjs` refuses to
  inline scripts, and `verify` fails on one. The script that must run before paint is a classic
  file (`src/scripts/classic/boot.js`, imported with `?url&no-inline`).
- **The page is complete and still as rendered.** No JavaScript and reduced motion show
  everything. Nothing is hidden waiting for a script: what scrolls in is held back only by
  the script that will show it, and only while it is below the screen.
- **Logic lives in `src/lib` as pure functions with tests; `src/scripts` only binds it to the
  DOM.** A script never imports a build-time module (`flags`, `pages`, `site`, `schema`, the
  copy): the Free switch reads the build's environment (`check` enforces it).
- **One clock, one observer:** `requestAnimationFrame` only in `scripts/ticker.ts`,
  `IntersectionObserver` only in `scripts/seen.ts`; `@keyframes` only in `styles/motion.css`
  and `styles/sections/crew.css`. Animate transform and opacity only.
- **Tokens:** every colour, curve, duration and rhythm is `styles/tokens.css`. Scripts read
  the motion ones from the page (`scripts/tokens.ts`).
- **Arabic is first class:** logical properties, `--flip` for what leans with the reading
  direction, characters never mirrored. **Every figure is set in Plex Mono (`.num`,
  `ui/Figures.astro`, `kit/CountUp.astro`):** in IBM Plex Sans Arabic a bare `0` reads as ٥,
  so Arabic prose says صفر / ولا. `npm test` and `verify` fail on a bare 0 outside `.num`.
- **Facts come from one place:** the page registry (`lib/pages.ts`), the price list
  (`lib/pricing.ts`), Rewards by Madar (`lib/rewards.ts`), contact (`lib/site.ts`), the plans'
  claims (`lib/plans.ts`, held against `madar-shared/authz/spec/plans.toml` by a test). The
  copy builds its sentences from them; a price typed into copy fails `npm test`.
- **Ink on Paper:** one solid button per spot (`btn-ink` on light, `btn-paper` on Ink), a
  second action is a `link-cta`; Teal only in small marks. No gradients, no glows. The crew
  are the owner's artwork: never redrawn, never mirrored.
- A class that sets `display` and is used with a utility (`hidden`, `lg:hidden`) must sit in
  `@layer components`, or the utility loses (unlayered CSS beats Tailwind's layers).
- Tap targets 44 px (`.hit`); no horizontal overflow at 360 px. `downloads/` is a separate site.

## File map

| Where | What |
|---|---|
| `src/lib/pages.ts` | **The page registry**: routing, header, footer, hreflang, sitemap, the archive and the checks read it |
| `src/lib/flags.ts`, `free-markers.ts` | the Free plan's switch, and what counts as Free copy |
| `src/lib/pricing.ts`, `rewards.ts`, `plans.ts`, `site.ts`, `schema.ts` | prices, Rewards, plan claims, links, JSON-LD |
| `src/lib/{math,text,carousel,stepper,pendulum,eyes,beams,sticky,spy,utm,prefetch}.ts` | the arithmetic and rules behind each behaviour |
| `src/lib/{tar,pack,routes,checks,agent,i18n-check,contrast,trusted}.ts` | the archive, the vhost's routing, the build's checks, the agent files, copy parity, the trusted-by parser |
| `src/scripts/main.ts` | every page's script: starts each binding (`dialogs`, `scroll`, `sticky`, `pricing`, `campaign`, `prefetch`, `gallery`, `spy`, `beams`, `reveal`, `count`, `walkthrough`, `crew`) |
| `src/i18n/{en,ar}.ts`, `src/i18n/pages/<key>.ts` | the words; Arabic typed against English |
| `src/components/kit/` | Section, Hero, FeatureGrid, CheckList, StepList, FaqList, DataTable, PlanTable, CtaBand, CountUp, CrewMoment, LedgerBeams, Page (a data page from its copy), Words |
| `src/components/media/` | Shot (a screenshot in its frame), Gallery (a strip of screens), FoodicsStage |
| `src/components/layout/` | Head (every page's head), BaseLayout, Doorway (the two bilingual front doors), Header, Footer, ContactSheet, StickyBar, ClosingBand |
| `src/styles/` | `tokens`, `base`, `motion`, `ui`, `kit`, `sections/*` |
| `src/data/trusted.json`, `src/assets/trusted/` | the trusted-by shops (written by `npm run trusted`) |
| `tests/` | `lib/` (pure modules, Node), `scripts/` (bindings, happy-dom) |

## Trusted by

The home hero's strip shows the shops in `src/data/trusted.json`, in its order, each as its
tile (its logo on its own ground, as the shop's own pages show it) with its name in type,
linked to the shop's own page. Nothing is fetched at build or run time: the assets are
vendored. To refresh them, or change the list or its order:

```bash
npm run trusted                          # the shops already listed
npm run trusted -- rue drops sash-coffee # these shops, in this order
npm run trusted -- --covers              # also each shop's cover image (off by default)
```

It reads `GET https://api.madar-pos.cloud/v1/public/orgs/brand?slug=<slug>` (name, logo,
colours) and `…/v1/public/orgs/favicon?slug=<slug>&size=512` (the tile). A shop with no logo
is kept with `logo: null` and shown by its name alone. `TrustedBy` shows each shop as its
logo alone (the uploaded file, transparency and all), drawn in one faint tone by CSS and
drifting sideways for ever; the row is repeated so there is no gap, and the repeats are
hidden from assistive technology. Reduced motion shows one still row. The logos are
set to one visual weight, not one height (`opticalFit` in `lib/trusted.ts`): each is sized
by what is actually drawn in its file and how solid it is, which the fetch script measures
into `trusted.json` (`npm run trusted -- --measure` measures again without fetching). `verify` fails if a
listed shop or its image is missing from the home hero, or if a repeat could be read or
focused.

## Add a page

`npm run new:page -- partners` adds the registry entry, `src/i18n/pages/partners.ts` (both
languages) and `src/pages/[lang]/partners.astro` (`--remove` takes them out). Write the copy,
replacing every `TODO`; a page is its sections (`text`, `grid`, `steps`, `checks`, `faq`,
`table`, `band`). Then `npm test && npm run build && npm run check && npm run verify`. Its
share card: `pages` in `scripts/og.mjs`, then `npm run og -- <key>` (the home card until then).

## Checks

| Command | What it is |
|---|---|
| `npm test` | unit tests: every `src/lib` module and the bindings; copy parity, prices and plan claims against their sources, no bare 0 in Arabic, no Free leak when hidden |
| `npm run check` | `astro check`, `tsc -p sw`, `scripts/lint.mjs` (the rules above) |
| `npm run verify` | reads `dist/`: registry pages built, links and anchors, assets, inline scripts, alt text, headings, names and ids, hreflang and its pairs, the sitemap, share cards, copy parity, the trusted-by strip, Markdown copies and `llms.txt`, the vhost's addresses, the archive against its manifest and the vhost's CSP, the built service worker run in a stand-in scope (it installs, unpacks and answers from its archive, offline too), and the Free plan in the build's mode. CI runs it after the build; it needs no browser |
| `npm run walk` | every page × language × 390/820/1440 px in Chromium against a running site (`SITE_URL`, default the local preview): console, failed requests, overflow, images, the trusted-by logos in the hero, focus rings, the Arabic 0, reduced motion; screenshots to `SHOTS` |

## Deploy

Same as the dashboard: push a `v*.*.*` tag. `.github/workflows/deploy.yml` builds the site on
Node 22 and rsyncs `site/dist/` to `/var/www/madar-get` with `--delete` (hashed files in
`assets/` are protected). How the server answers is `deploy/nginx/get.madar-pos.cloud`;
`src/lib/routes.ts` mirrors it for the checks:

- Folder addresses serve their page; `/en/pricing`, `…/index.html` and `…/pricing.html` 301 to
  `/en/pricing/`. `/` serves `get.html` (the build writes the root page under that name too):
  both languages on one page, no script, no redirect (owner).
- Short addresses 301: `/pricing`, `/features`, `/faq`, `/about`, `/contact`; `/privacy` and
  `/terms` to the legal site; `/docs`, `/api`, `/developers` to `/en/developers/`; `/en/free/`
  and `/ar/free/` to `/free/<lang>/`.
- Unknown paths get a real 404 with `/404.html` (`/404.md` for `Accept: text/markdown`); with
  that header a folder serves its `index.md`.
- `/assets/…` has a one-year immutable cache; every text file ships `.br` and `.gz` copies.

## Files for agents and search

Written at build time from the built pages (`scripts/agent-files.mjs`, `src/lib/agent.ts`):
`<page>/index.md` for every page, `/index.md`, `/free/index.md` (while Free is shown),
`/404.md`, `/llms.txt`, `/llms-full.txt`; `/sitemap.xml` (the language pages with `lastmod`
and their alternates); `/robots.txt`; `/.well-known/mcp.json`. JSON-LD is `src/lib/schema.ts`.

## The archive: the whole site, offline

Once a visitor's first page has loaded, a service worker (`sw/sw.ts`, bundled into `/sw.js` by
`integrations/pack.mjs`) fetches every file a visit needs as one file,
`assets/pack.<hash>.tar`, unpacks it into the browser's cache and from then on answers the
site's requests from it, online or offline (owner). Before it lands, a file that is in it
waits up to 3 s for it, then comes on its own. A release ships a new archive under a new name;
the new worker unpacks it while the old one serves, then takes over. What goes in, and which
width of an image is kept, are `src/lib/pack.ts`'s rules, shared by the build and the worker;
the tar is `src/lib/tar.ts`. A page the worker answers carries the vhost's own CSP, read from
`deploy/nginx/madar-csp-public.conf` at build time (`verify` fails if they differ).

## Change things

| What | Where |
|---|---|
| Words (EN and AR) | `src/i18n/en.ts`, `src/i18n/ar.ts` |
| Prices | `src/lib/pricing.ts` (the page opens on `DEFAULT_PACKAGE`); Rewards: `src/lib/rewards.ts` |
| Phone, email, socials, dashboard and store links | `src/lib/site.ts`, `../shared/apps.ts` |
| Home page order | `src/pages/[lang]/index.astro` |
| An area's screens | `screens` on each `Area` (home), `shots` on each `FeatureArea` (features) |
| Screenshots | masters in `src/assets/shots/{en,ar}/<id>.webp`; `npm run shots -- ~/Desktop/Madar` |
| Share cards | `public/og/{en,ar}-{page}.jpg`; `npm run og` (they show each page's heading and lead) |
| Colours, type, motion, spacing | `src/styles/tokens.css` |

## Analytics

Umami Cloud, cookieless, off until the build has `PUBLIC_UMAMI_WEBSITE_ID`; it counts only on
get.madar-pos.cloud. Buttons carry `data-umami-event` and `data-umami-event-where`. Campaign
tags (`utm_*`, click ids) are kept for the visit and copied onto the sign-up links
(`scripts/campaign.ts`). The Meta Pixel is off until `PUBLIC_META_PIXEL_ID`, live host only.
