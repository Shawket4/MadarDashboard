// Rebuilds manifest.json from the directory layout  <root>/files/<product>/<version>/<file>
//   node scripts/manifest.mjs [root]        root defaults to /var/www/madar-downloads
// Writes <root>/files/manifest.json (atomically) and the stable "latest" symlinks
//   <root>/files/<product>/latest/<file with its version replaced by "latest">
// A file is listed only beside its <file>.sha256 (what CI uploads), and only when that names the
// file's bytes: an upload cut short (its sidecar never sent) or a sidecar for other bytes is left off
// the page and the latest links. The hashes are remembered in files/.sha256-checked.json by size and
// mtime, so a rebuild hashes only what is new or changed.
// scripts/manifest.py is the same thing for the box, which has no Node: keep them equal
// (scripts/manifest.test.mjs runs both and compares).
// Also writes the Windows update channels, files/updates/<product>/windows/{stable,beta,history}.json,
// from each release's signed update (CI's <zip>.release.json + .sig): copied unchanged, never signed here.
import { readdirSync, statSync, readFileSync, writeFileSync, renameSync, mkdirSync, lstatSync, readlinkSync, symlinkSync, unlinkSync, existsSync, createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The git tag a product's version comes from (the page shows it; the default is "v"). */
export const TAG_PREFIX = { dawam: "staff-v", dashboard: "dash-v", kitchen: "kitchen-v" };

const SHA = /^[0-9a-f]{64}$/;
/** Beside a file, never a file of its own on the page. */
const SIDECARS = [".sha256", ".partial", ".release.json", ".sig"];
const visible = (n) => !n.startsWith(".") && !SIDECARS.some((s) => n.endsWith(s));
/** Folders under files/ that are not products. */
const NOT_PRODUCTS = ["updates"];
/** In files/: {"<product>/<version>/<name>": [size, "mtime_ns", sha]}, each file's SHA-256 as last hashed. */
const CHECKED = ".sha256-checked.json";
const iso = (ms) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace(".000Z", "Z");

/** 1.10.0 > 1.9.0 > 1.9.0-beta.1: numeric parts, then a release beats its pre-release. */
export function versionKey(v) {
  const [core, pre = ""] = v.split(/-(.*)/s);
  return [core.split(".").map((x) => parseInt(x, 10) || 0), pre];
}
export function compareVersions(a, b) {
  const [na, pa] = versionKey(a), [nb, pb] = versionKey(b);
  for (let i = 0; i < Math.max(na.length, nb.length); i++) if ((na[i] ?? 0) !== (nb[i] ?? 0)) return (na[i] ?? 0) - (nb[i] ?? 0);
  if (!pa !== !pb) return pa ? -1 : 1;
  return pa < pb ? -1 : pa > pb ? 1 : 0;
}

async function sha256(file) {
  const h = createHash("sha256");
  for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest("hex");
}

function loadChecked(files) {
  try {
    const got = JSON.parse(readFileSync(path.join(files, CHECKED), "utf8"));
    return got && typeof got === "object" && !Array.isArray(got) ? got : {};
  } catch {
    return {};
  }
}

/** The file's SHA-256: remembered while its size and mtime stay the same, else hashed. */
async function checkedSha(checked, seen, rel, file) {
  const st = statSync(file, { bigint: true });
  const key = [Number(st.size), String(st.mtimeNs)];
  const hit = checked[rel];
  const sha = Array.isArray(hit) && hit.length === 3 && hit[0] === key[0] && hit[1] === key[1] ? hit[2] : await sha256(file);
  seen[rel] = [...key, sha];
  return sha;
}

export async function buildManifest(root) {
  const files = path.join(root, "files");
  const checked = loadChecked(files);
  const seen = {};
  const products = {};
  const dirs = (d) => readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".")).map((e) => e.name);
  for (const product of existsSync(files) ? dirs(files).sort() : []) {
    if (NOT_PRODUCTS.includes(product)) continue;
    const releases = [];
    for (const version of dirs(path.join(files, product)).filter((v) => v !== "latest")) {
      const dir = path.join(files, product, version);
      const tag = `${TAG_PREFIX[product] ?? "v"}${version}`;
      const list = [];
      for (const name of readdirSync(dir).filter(visible).sort()) {
        const f = path.join(dir, name);
        const st = statSync(f);
        if (!st.isFile()) continue;
        const side = existsSync(`${f}.sha256`) ? readFileSync(`${f}.sha256`, "utf8").trim().split(/\s+/)[0].toLowerCase() : "";
        const rel = `${product}/${version}/${name}`;
        if (!SHA.test(side)) {
          console.error(`not listed: ${rel} has no .sha256 (an upload not finished?)`);
          continue;
        }
        if ((await checkedSha(checked, seen, rel, f)) !== side) {
          console.error(`not listed: ${rel} is not the bytes its .sha256 names`);
          continue;
        }
        list.push({ name, size: st.size, sha256: side, url: `/files/${product}/${version}/${name}`, date: iso(st.mtimeMs), tag });
      }
      if (list.length) releases.push({ version, tag, date: list.map((x) => x.date).sort().at(-1), files: list });
    }
    releases.sort((a, b) => compareVersions(b.version, a.version));
    if (releases.length) products[product] = { releases };
  }
  if (existsSync(files)) writeJson(path.join(files, CHECKED), seen);
  return { generated: iso(Date.now()), products };
}

/** Points files/<product>/latest/ at the newest stable release (else the newest one). */
export function linkLatest(root, manifest) {
  for (const [product, { releases }] of Object.entries(manifest.products)) {
    const rel = releases.find((r) => !r.version.includes("-")) ?? releases[0];
    const dir = path.join(root, "files", product, "latest");
    mkdirSync(dir, { recursive: true });
    const want = new Map();
    for (const f of rel.files) {
      if (!f.name.includes(rel.version)) continue; // a file without its version in the name has no stable twin
      const link = f.name.replace(rel.version, "latest");
      want.set(link, `../${rel.version}/${f.name}`);
      f.latest = `/files/${product}/latest/${link}`;
    }
    for (const [link, target] of want) {
      const p = path.join(dir, link);
      const cur = lstatSync(p, { throwIfNoEntry: false });
      if (cur?.isSymbolicLink() && readlinkSync(p) === target) continue;
      const tmp = `${p}.tmp`;
      if (lstatSync(tmp, { throwIfNoEntry: false })) unlinkSync(tmp);
      symlinkSync(target, tmp);
      renameSync(tmp, p); // atomic: a download in flight never sees a gap
    }
    for (const n of readdirSync(dir)) if (!want.has(n) && lstatSync(path.join(dir, n)).isSymbolicLink()) unlinkSync(path.join(dir, n));
  }
}

/** The signed Windows update beside a release's zip, or null. A zip that is not the one signed
 * (an upload cut short, a stray file) is never offered. */
function signedUpdate(root, product, version, f) {
  if (!f.name.endsWith("-windows.zip")) return null;
  const p = path.join(root, "files", product, version, f.name);
  if (!existsSync(`${p}.release.json`) || !existsSync(`${p}.release.json.sig`)) return null;
  const text = readFileSync(`${p}.release.json`, "utf8");
  const signature = readFileSync(`${p}.release.json.sig`, "utf8").trim();
  let meta;
  try {
    meta = JSON.parse(text);
  } catch {
    return null;
  }
  if (meta.size !== f.size || String(meta.sha256 ?? "").toLowerCase() !== f.sha256) return null;
  return { version, tag: f.tag, prerelease: version.includes("-"), release: text, signature };
}

const writeJson = (p, v) => {
  writeFileSync(`${p}.tmp`, JSON.stringify(v, null, 2) + "\n");
  renameSync(`${p}.tmp`, p);
};

/** files/updates/<product>/windows/: stable.json (the newest stable signed update), beta.json
 * (the newest, pre-releases too), history.json (all). */
export function writeUpdates(root, manifest) {
  for (const [product, { releases }] of Object.entries(manifest.products)) {
    const signed = [];
    for (const rel of releases) for (const f of rel.files) {
      const u = signedUpdate(root, product, rel.version, f);
      if (u) signed.push(u);
    }
    const dir = path.join(root, "files", "updates", product, "windows");
    if (!signed.length && !existsSync(dir)) continue;
    mkdirSync(dir, { recursive: true });
    const head = { schema: 1, app: product, platform: "windows" };
    const picks = { stable: signed.find((u) => !u.prerelease) ?? null, beta: signed[0] ?? null };
    for (const [channel, u] of Object.entries(picks)) {
      const p = path.join(dir, `${channel}.json`);
      if (!u) {
        if (existsSync(p)) unlinkSync(p);
        continue;
      }
      writeJson(p, { ...head, channel, version: u.version, release: u.release, signature: u.signature });
    }
    writeJson(path.join(dir, "history.json"), { ...head, releases: signed });
  }
}

export async function run(root) {
  const manifest = await buildManifest(root);
  linkLatest(root, manifest);
  writeUpdates(root, manifest);
  const out = path.join(root, "files", "manifest.json");
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(`${out}.tmp`, JSON.stringify(manifest, null, 2) + "\n");
  renameSync(`${out}.tmp`, out);
  return manifest;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] ?? "/var/www/madar-downloads");
  const m = await run(root);
  const n = Object.values(m.products).reduce((a, p) => a + p.releases.reduce((b, r) => b + r.files.length, 0), 0);
  console.log(`manifest: ${Object.keys(m.products).length} products, ${n} files -> ${root}/files/manifest.json`);
}
