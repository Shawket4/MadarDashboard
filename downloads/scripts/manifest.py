#!/usr/bin/env python3
"""Same as manifest.mjs, for the box (no Node there): python3 manifest.py [root].
Installed as /usr/local/bin/madar-downloads-rebuild. Keep the two equal
(manifest.test.mjs runs both on one tree and compares).

A file is listed only beside its <file>.sha256, and only when that names the
file's bytes (hashed once, then remembered by size and mtime in
files/.sha256-checked.json): an upload cut short is never on the page.

Also writes the Windows update channels, files/updates/<product>/windows/
{stable,beta,history}.json, from each release's signed update (CI's
<zip>.release.json + .sig, madar tool/ota/make_release.py): the release text
and its signature, copied unchanged. The box never signs anything; the apps
check the signature before believing a byte."""
import hashlib, json, os, re, sys, time

TAG_PREFIX = {"dawam": "staff-v", "dashboard": "dash-v", "kitchen": "kitchen-v"}
SHA = re.compile(r"^[0-9a-f]{64}$")
# Beside a file, never a file of its own on the page.
SIDECARS = (".sha256", ".partial", ".release.json", ".sig")
# Folders under files/ that are not products.
NOT_PRODUCTS = ("updates",)
# In files/: each listed file's SHA-256 as last hashed, by its size and mtime, so a
# rebuild hashes only what is new or changed. {"<product>/<version>/<name>": [size, "mtime_ns", sha]}
CHECKED = ".sha256-checked.json"


def iso(t):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(int(t)))


def vkey(v):
    core, _, pre = v.partition("-")
    return ([int(re.match(r"\d*", x).group() or 0) for x in core.split(".")], pre)


def newer(a):  # sort key, newest first handled by reverse
    nums, pre = vkey(a)
    return (nums + [0] * (8 - len(nums)), 0 if pre else 1, pre)


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def dirs(d):
    return sorted(e for e in os.listdir(d) if os.path.isdir(os.path.join(d, e)) and not e.startswith("."))


def load_checked(files):
    try:
        with open(os.path.join(files, CHECKED)) as f:
            got = json.load(f)
        return got if isinstance(got, dict) else {}
    except (OSError, ValueError):
        return {}


def checked_sha(checked, seen, rel, p):
    """The file's SHA-256: remembered while its size and mtime stay the same, else hashed."""
    st = os.stat(p)
    key = [st.st_size, str(st.st_mtime_ns)]
    hit = checked.get(rel)
    sha = hit[2] if isinstance(hit, list) and len(hit) == 3 and hit[:2] == key else sha256(p)
    seen[rel] = key + [sha]
    return sha


def build(root):
    """A file is listed only beside its <file>.sha256, and only when that names the
    file's bytes: an upload cut short (its sidecar never sent) or a sidecar for other
    bytes is left off the page and the latest links."""
    files = os.path.join(root, "files")
    checked, seen = load_checked(files), {}
    products = {}
    for product in dirs(files) if os.path.isdir(files) else []:
        if product in NOT_PRODUCTS:
            continue
        releases = []
        for version in dirs(os.path.join(files, product)):
            if version == "latest":
                continue
            d = os.path.join(files, product, version)
            tag = TAG_PREFIX.get(product, "v") + version
            lst = []
            for name in sorted(os.listdir(d)):
                if name.startswith(".") or name.endswith(SIDECARS):
                    continue
                p = os.path.join(d, name)
                if not os.path.isfile(p):
                    continue
                side = ""
                if os.path.exists(p + ".sha256"):
                    parts = open(p + ".sha256").read().split()
                    side = parts[0].lower() if parts else ""
                rel = f"{product}/{version}/{name}"
                if not SHA.match(side):
                    print(f"not listed: {rel} has no .sha256 (an upload not finished?)", file=sys.stderr)
                    continue
                if checked_sha(checked, seen, rel, p) != side:
                    print(f"not listed: {rel} is not the bytes its .sha256 names", file=sys.stderr)
                    continue
                lst.append({"name": name, "size": os.path.getsize(p), "sha256": side,
                            "url": f"/files/{product}/{version}/{name}", "date": iso(os.path.getmtime(p)), "tag": tag})
            if lst:
                releases.append({"version": version, "tag": tag, "date": max(x["date"] for x in lst), "files": lst})
        releases.sort(key=lambda r: newer(r["version"]), reverse=True)
        if releases:
            products[product] = {"releases": releases}
    if os.path.isdir(files):
        write_json(os.path.join(files, CHECKED), seen)
    return {"generated": iso(time.time()), "products": products}


def link_latest(root, m):
    for product, pr in m["products"].items():
        rel = next((r for r in pr["releases"] if "-" not in r["version"]), pr["releases"][0])
        d = os.path.join(root, "files", product, "latest")
        os.makedirs(d, exist_ok=True)
        want = {}
        for f in rel["files"]:
            if rel["version"] not in f["name"]:
                continue
            link = f["name"].replace(rel["version"], "latest", 1)
            want[link] = f"../{rel['version']}/{f['name']}"
            f["latest"] = f"/files/{product}/latest/{link}"
        for link, target in want.items():
            p = os.path.join(d, link)
            if os.path.islink(p) and os.readlink(p) == target:
                continue
            if os.path.lexists(p + ".tmp"):
                os.unlink(p + ".tmp")
            os.symlink(target, p + ".tmp")
            os.replace(p + ".tmp", p)
        for n in os.listdir(d):
            if n not in want and os.path.islink(os.path.join(d, n)):
                os.unlink(os.path.join(d, n))


def signed_update(root, product, version, f):
    """The signed Windows update beside a release's zip, or None. A zip that
    is not the one signed (an upload cut short, a stray file) is never offered."""
    if not f["name"].endswith("-windows.zip"):
        return None
    p = os.path.join(root, "files", product, version, f["name"])
    if not (os.path.isfile(p + ".release.json") and os.path.isfile(p + ".release.json.sig")):
        return None
    text = open(p + ".release.json", "rb").read().decode("utf-8")
    sig = open(p + ".release.json.sig").read().strip()
    try:
        meta = json.loads(text)
    except ValueError:
        return None
    if meta.get("size") != f["size"] or str(meta.get("sha256", "")).lower() != f["sha256"]:
        return None
    return {"version": version, "tag": f["tag"], "prerelease": "-" in version, "release": text, "signature": sig}


def write_json(path, value):
    with open(path + ".tmp", "w") as out:
        json.dump(value, out, indent=2, ensure_ascii=False)
        out.write("\n")
    os.replace(path + ".tmp", path)


def write_updates(root, m):
    """files/updates/<product>/windows/: stable.json (the newest stable signed
    update), beta.json (the newest, pre-releases too), history.json (all)."""
    for product, pr in m["products"].items():
        signed = []
        for rel in pr["releases"]:  # newest first
            for f in rel["files"]:
                u = signed_update(root, product, rel["version"], f)
                if u:
                    signed.append(u)
        d = os.path.join(root, "files", "updates", product, "windows")
        if not signed and not os.path.isdir(d):
            continue
        os.makedirs(d, exist_ok=True)
        head = {"schema": 1, "app": product, "platform": "windows"}
        picks = {"stable": next((u for u in signed if not u["prerelease"]), None), "beta": signed[0] if signed else None}
        for channel, u in picks.items():
            path = os.path.join(d, channel + ".json")
            if u is None:
                if os.path.exists(path):
                    os.unlink(path)
                continue
            write_json(path, {**head, "channel": channel, "version": u["version"], "release": u["release"],
                              "signature": u["signature"]})
        write_json(os.path.join(d, "history.json"), {**head, "releases": signed})


if __name__ == "__main__":
    root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "/var/www/madar-downloads")
    m = build(root)
    link_latest(root, m)
    write_updates(root, m)
    out = os.path.join(root, "files", "manifest.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out + ".tmp", "w") as f:
        json.dump(m, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(out + ".tmp", out)
    n = sum(len(r["files"]) for p in m["products"].values() for r in p["releases"])
    print(f"manifest: {len(m['products'])} products, {n} files -> {out}")
