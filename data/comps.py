#!/usr/bin/env python3
"""Data helper for the AI comps dashboards. Touches ONLY the single `const DATA = ...;` line of a page.

  python3 data/comps.py list btm-power|colo|neocloud        # existing deals, for de-duplication
  python3 data/comps.py add-btm deal.json [--date YYYY-MM-DD] [--dry-run] [--force]
  python3 data/comps.py verify                               # every page's DATA line parses and round-trips

See data/README.md for the rules. This script never edits or removes an existing row.
"""
import json, sys, re, datetime, difflib, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ("colo", "neocloud", "btm-power")
PREFIX = "const DATA = "
BTM_KEYS = ["n","prov","cust","ctype","site","st","cat","tech","mw","term","ext","ann","cod","firm","struct","url","note","val","valBasis","ll","approx","country","excl","capexKw","capexLbl","kwmo","kwmoLbl","mwhP","mwhLbl"]
CATS = {"LT","Bridge","Comm","Equip","Grid"}
FIRMS = {"Binding","Conditional","Framework","MOU/LOI","Reported","Cancelled"}
CTYPES = {"Hyperscaler","Frontier lab","Neocloud","Colo / developer","Utility","Undisclosed"}
EXCL_MARKERS = ("PORTFOLIO ROW", "xcluded from MW totals")

def die(msg): sys.exit("ERROR: " + msg)

def read(page):
    path = os.path.join(ROOT, page, "index.html")
    lines = open(path, encoding="utf-8").read().split("\n")
    idx = [i for i, l in enumerate(lines) if l.startswith(PREFIX)]
    if len(idx) != 1: die(f"{page}: expected exactly one DATA line, found {len(idx)}. The page layout changed; stop and report.")
    raw = lines[idx[0]].rstrip()
    if not raw.endswith(";"): die(f"{page}: DATA line does not end with ';'")
    return path, lines, idx[0], json.loads(raw[len(PREFIX):-1])

def dump(data): return PREFIX + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";"

def norm(s): return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()

def cmd_list(page):
    _, _, _, D = read(page)
    for d in D["deals"]:
        if page == "btm-power": print(f"{d['ann']} | {d['cat']:6} | {d['mw']} MW | {d['n']} | {d['prov']} -> {d['cust']} | {d['site']}")
        elif page == "colo": print(f"{d['announced']} | {d['itMw']} MW | {d['deal']} | {d.get('ticker')} -> {d.get('tenant')}")
        else: print(f"{d['announced']} | {d.get('gpuCount')} GPUs | {d['deal']} | {d.get('platform')} | {d.get('tenantType')}")
    print(f"-- {len(D['deals'])} deals" + (f", asOf {D.get('asOf')}" if 'asOf' in D else ""))

def cmd_verify():
    for p in PAGES:
        _, lines, i, D = read(p)
        names = [d.get("n") or d.get("deal") for d in D["deals"]]
        dup = sorted({n for n in names if names.count(n) > 1})
        print(f"{p}: {len(D['deals'])} deals, DATA line parses" + (f", DUPLICATE NAMES {dup}" if dup else ""))
        if dup: sys.exit(1)

def build_btm(src, today):
    d = dict(src)
    for k in ("n","prov","cust","ctype","site","cat","tech","ann","firm","struct","url","note"):
        if not isinstance(d.get(k), str) or not d[k].strip(): die(f"missing or empty text field '{k}'")
    if d["cat"] not in CATS: die(f"cat must be one of {sorted(CATS)}")
    if d["firm"] not in FIRMS: die(f"firm must be one of {sorted(FIRMS)}")
    if d["ctype"] not in CTYPES: die(f"ctype must be one of {sorted(CTYPES)}")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d["ann"]): die("ann must be YYYY-MM-DD")
    ann = datetime.date.fromisoformat(d["ann"])
    if ann > today: die("ann is in the future")
    if not re.match(r"https://\S+$", d["url"]): die("url must be a single https:// link to the primary source")
    if not (isinstance(d.get("mw"), (int, float)) and not isinstance(d["mw"], bool) and 0 < d["mw"] < 50000): die("mw must be a positive number (MW)")
    for k in ("term", "ext", "val"):
        v = d.get(k)
        if v is not None and (isinstance(v, bool) or not isinstance(v, (int, float)) or v < 0): die(f"{k} must be a non-negative number or null")
    if d.get("cod") is not None and not re.fullmatch(r"\d{4}(-\d{2})?", str(d["cod"])): die("cod must be 'YYYY', 'YYYY-MM' or null")
    if (d.get("val") is None) != (not d.get("valBasis")): die("val and valBasis go together: give both or neither")
    ll = d.get("ll")
    if ll is not None and not (isinstance(ll, list) and len(ll) == 2 and -90 <= ll[0] <= 90 and -180 <= ll[1] <= 180): die("ll must be [lat, lon] or null")
    d.setdefault("st", ""); d.setdefault("term", None); d.setdefault("ext", None); d.setdefault("cod", None)
    d.setdefault("val", None); d.setdefault("valBasis", None); d.setdefault("ll", None); d.setdefault("country", "US")
    d["approx"] = bool(d.get("approx", True))
    if d["val"] is not None: d["val"] = round(d["val"], 1)
    d["capexKw"] = d["capexLbl"] = d["kwmo"] = d["kwmoLbl"] = d["mwhP"] = d["mwhLbl"] = None
    if d.get("capex"):
        usd_mm, mw, label = d["capex"]; d["capexKw"] = round(usd_mm * 1000 / mw); d["capexLbl"] = label
    if d.get("rev"):
        usd_mm, mw, years, label = d["rev"]; d["kwmo"] = round(usd_mm * 1e6 / (mw * 1000) / (years * 12), 1); d["kwmoLbl"] = label
    if d.get("mwh"):
        d["mwhP"], d["mwhLbl"] = d["mwh"]
    d["excl"] = d["cat"] == "Grid" or any(m in d["note"] for m in EXCL_MARKERS)
    extra = set(d) - set(BTM_KEYS) - {"capex", "rev", "mwh"}
    if extra: die(f"unknown fields {sorted(extra)}")
    return {k: d[k] for k in BTM_KEYS}

def cmd_add_btm(path, date, dry, force):
    today = datetime.date.fromisoformat(date) if date else datetime.date.today()
    src = json.load(open(path, encoding="utf-8"))
    rows = src if isinstance(src, list) else [src]
    page_path, lines, i, D = read("btm-power")
    before = lines[i]
    if dump(D) != before.rstrip(): die("btm-power DATA line does not round-trip byte-for-byte; someone changed its format. Stop and report.")
    for s in rows:
        new = build_btm(s, today)
        for e in D["deals"]:
            same_name = norm(e["n"]) == norm(new["n"])
            close = difflib.SequenceMatcher(None, norm(e["n"]), norm(new["n"])).ratio() > 0.86
            same_deal = norm(e["prov"]) == norm(new["prov"]) and norm(e["cust"]) == norm(new["cust"]) and abs((e["mw"] or 0) - new["mw"]) <= 0.02 * new["mw"]
            same_url = e["url"].rstrip("/") == new["url"].rstrip("/")
            if same_name: die(f"a deal named '{e['n']}' already exists")
            if (close or same_deal or same_url) and not force:
                die(f"possible duplicate of existing row '{e['n']}' ({e['prov']} -> {e['cust']}, {e['mw']} MW, {e['ann']}). Check it; rerun with --force only if it is genuinely a different deal.")
        D["deals"].append(new)
        print(f"+ {new['n']} | {new['cat']} | {new['mw']} MW | {new['ann']} | capexKw={new['capexKw']} kwmo={new['kwmo']} mwhP={new['mwhP']} excl={new['excl']}")
    D["asOf"] = today.isoformat()
    lines[i] = dump(D)
    json.loads(lines[i][len(PREFIX):-1].replace("<\\/", "</"))
    if dry: print("dry run: nothing written"); return
    open(page_path, "w", encoding="utf-8").write("\n".join(lines))
    print(f"btm-power now has {len(D['deals'])} deals, asOf {D['asOf']}")

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["list"] and len(a) == 2 and a[1] in PAGES: cmd_list(a[1])
    elif a[:1] == ["verify"]: cmd_verify()
    elif a[:1] == ["add-btm"] and len(a) >= 2:
        date = a[a.index("--date") + 1] if "--date" in a else None
        cmd_add_btm(a[1], date, "--dry-run" in a, "--force" in a)
    else: sys.exit(__doc__)
