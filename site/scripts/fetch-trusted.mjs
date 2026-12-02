// Fetches the "Trusted by" shops' public brands and vendors them into the site:
//   npm run trusted                      the shops already in src/data/trusted.json, in its order
//   npm run trusted -- rue drops         these shops, in this order (replaces the list)
//   npm run trusted -- --covers          also each shop's cover image (off by default)
// For each shop it reads GET /v1/public/orgs/brand?slug=<slug> (name, logo, colours), then
// downloads the logo it names and the shop's own tile (GET /v1/public/orgs/favicon: the logo
// on the shop's ground, drawn by the API). Files go to src/assets/trusted/ and the facts to
// src/data/trusted.json; pages read those (src/data/trusted.ts) and never the API.
// Read-only GETs to public endpoints, a generic User-Agent, nothing about this project sent.
// A shop that does not resolve stops the run; a shop with no logo is kept with `logo: null`
// and is shown by its name set in type. The parsing is src/lib/trusted.ts (unit-tested).
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import sharp from "sharp";
import { parseBrand, brandEndpoint, tileEndpoint, isSlug, isShopAsset, fileStem, plateFor, inkBox } from "../src/lib/trusted.ts";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assets = path.join(site, "src/assets/trusted");
const dataFile = path.join(site, "src/data/trusted.json");
const UA = "Mozilla/5.0 (compatible; site-build/1.0)";
/** The longest side a vendored logo keeps, px (it is shown far smaller). */
const LOGO_MAX = 800;
const TILE = 512;

const args = process.argv.slice(2);
const covers = args.includes("--covers");
const named = args.filter((a) => !a.startsWith("--"));
const before = JSON.parse(await readFile(dataFile, "utf8").catch(() => '{"shops":[]}'));

/** Where a vendored logo is drawn and how solidly (lib/trusted.ts, inkBox): the band sizes by it. */
async function measure(webp) {
  const { data, info } = await sharp(webp).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return inkBox(data, info.width, info.height);
}

// `npm run trusted -- --measure`: measure the logos already here again, fetching nothing.
if (args.includes("--measure")) {
  for (const shop of before.shops) {
    if (!shop.logo) continue;
    shop.logo.ink = await measure(await readFile(path.join(assets, shop.logo.file)));
    console.log(`${shop.slug}: drawn ${shop.logo.ink?.width}×${shop.logo.ink?.height} of ${shop.logo.width}×${shop.logo.height}, ${Math.round((shop.logo.ink?.coverage ?? 0) * 100)}% ink`);
  }
  await writeFile(dataFile, `${JSON.stringify(before, null, 2)}\n`);
  process.exit(0);
}
const slugs = named.length ? named : before.shops.map((s) => s.slug);
if (!slugs.length) throw new Error("No shops named, and src/data/trusted.json lists none: npm run trusted -- <slug> …");
for (const slug of slugs) if (!isSlug(slug)) throw new Error(`"${slug}" is not a shop's address name`);

/** GET with a time limit and a few tries: the API's host drops a connection now and then. */
async function get(url, accept, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    if (i) await wait(2000 * i);
    try {
      let at = url;
      // Redirects are followed by hand so every hop stays on the API's own host.
      for (let hop = 0; hop < 4; hop++) {
        if (!isShopAsset(at)) throw new Error(`refusing to fetch ${new URL(at).host}`);
        const res = await fetch(at, { headers: { "user-agent": UA, accept }, redirect: "manual", signal: AbortSignal.timeout(20000) });
        if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
          at = new URL(res.headers.get("location"), at).href;
          continue;
        }
        return res;
      }
      throw new Error("too many redirects");
    } catch (error) {
      last = error;
    }
  }
  throw new Error(`${new URL(url).pathname}: ${last?.message ?? last}`);
}

/** The colour of a mark: the mean of its opaque pixels, #rrggbb. */
async function markColour(buffer) {
  const { data } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    n++;
    for (let c = 0; c < 3; c++) sum[c] += data[i + c];
  }
  return n ? `#${sum.map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("")}` : null;
}

await mkdir(assets, { recursive: true });
const shops = [];
for (const slug of slugs) {
  const res = await get(brandEndpoint(slug), "application/json");
  if (!res.ok) throw new Error(`${slug}: ${brandEndpoint(slug)} answered ${res.status}. Not a shop with its own page; nothing was written for it.`);
  const brand = parseBrand(slug, await res.json());
  const shop = { slug, name: brand.name, href: brand.href, mark: brand.mark, colors: brand.colors, markColor: null, plate: null, logo: null, tile: null, cover: null };

  if (brand.logoUrl) {
    await wait(1200);
    const original = Buffer.from(await (await get(brand.logoUrl, "image/*")).arrayBuffer());
    // The logo itself, untouched but for its size: no trim, no recolour, alpha kept.
    const out = await sharp(original).resize({ width: LOGO_MAX, height: LOGO_MAX, fit: "inside", withoutEnlargement: true }).webp({ lossless: true, effort: 6 }).toBuffer({ resolveWithObject: true });
    const file = `${fileStem(slug, "logo")}.webp`;
    await writeFile(path.join(assets, file), out.data);
    shop.logo = { file, width: out.info.width, height: out.info.height, bytes: out.data.length, from: new URL(brand.logoUrl).pathname, ink: await measure(out.data) };
    shop.markColor = brand.mark ? await markColour(out.data) : null;
    shop.plate = shop.markColor ? plateFor(shop.markColor) : "paper";

    await wait(1200);
    const tile = await get(tileEndpoint(slug, TILE), "image/png");
    if (tile.ok) {
      const t = await sharp(Buffer.from(await tile.arrayBuffer())).resize(TILE, TILE, { fit: "cover" }).webp({ lossless: true, effort: 6 }).toBuffer({ resolveWithObject: true });
      const tileFile = `${fileStem(slug, "tile")}.webp`;
      await writeFile(path.join(assets, tileFile), t.data);
      shop.tile = { file: tileFile, width: t.info.width, height: t.info.height, bytes: t.data.length, from: new URL(tileEndpoint(slug, TILE)).pathname + new URL(tileEndpoint(slug, TILE)).search };
    }
  } else {
    for (const kind of ["logo", "tile"]) await rm(path.join(assets, `${fileStem(slug, kind)}.webp`), { force: true });
  }

  if (covers && brand.coverUrl) {
    await wait(1200);
    const c = await sharp(Buffer.from(await (await get(brand.coverUrl, "image/*")).arrayBuffer())).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80, effort: 6 }).toBuffer({ resolveWithObject: true });
    const coverFile = `${fileStem(slug, "cover")}.webp`;
    await writeFile(path.join(assets, coverFile), c.data);
    shop.cover = { file: coverFile, width: c.info.width, height: c.info.height, bytes: c.data.length, from: new URL(brand.coverUrl).pathname };
  } else if (!covers) {
    shop.cover = before.shops.find((s) => s.slug === slug)?.cover ?? null;
  }

  shops.push(shop);
  console.log(`${slug}: ${shop.name}${shop.logo ? `, logo ${shop.logo.width}×${shop.logo.height} (${shop.logo.bytes} B)` : ", NO LOGO (its name is set in type)"}${shop.tile ? `, tile ${shop.tile.bytes} B` : ""}${shop.cover ? `, cover ${shop.cover.bytes} B` : ""}`);
  await wait(1200);
}

// Files of shops no longer listed go with them.
for (const old of before.shops) {
  if (slugs.includes(old.slug)) continue;
  for (const kind of ["logo", "tile", "cover"]) await rm(path.join(assets, `${fileStem(old.slug, kind)}.webp`), { force: true });
}

const data = {
  about: "Written by scripts/fetch-trusted.mjs (npm run trusted). Do not edit by hand: edit the list by running it with the slugs, in order.",
  fetched: new Date().toISOString().slice(0, 10),
  source: { brand: brandEndpoint("{slug}").replace("%7Bslug%7D", "{slug}"), tile: tileEndpoint("{slug}").replace("%7Bslug%7D", "{slug}") },
  shops,
};
await writeFile(dataFile, `${JSON.stringify(data, null, 2)}\n`);
console.log(`${shops.length} shops → src/data/trusted.json, src/assets/trusted/`);
