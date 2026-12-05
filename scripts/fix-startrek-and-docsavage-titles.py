#!/usr/bin/env python3
import concurrent.futures
import html as html_mod
import json
import os
import re
import struct
import urllib.parse
import urllib.request
from datetime import datetime

UA = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def img_dims(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) >= 24:
        return struct.unpack(">II", data[16:24])
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        pos = 12
        while pos + 8 <= len(data):
            cid = data[pos : pos + 4]
            clen = struct.unpack("<I", data[pos + 4 : pos + 8])[0]
            payload = data[pos + 8 : pos + 8 + clen]
            if cid == b"VP8X" and len(payload) >= 10:
                w = 1 + int.from_bytes(payload[4:7], "little")
                h = 1 + int.from_bytes(payload[7:10], "little")
                return w, h
            if cid == b"VP8 " and len(payload) >= 10:
                w, h = struct.unpack("<HH", payload[6:10])
                return w & 0x3FFF, h & 0x3FFF
            if cid == b"VP8L" and len(payload) >= 5:
                b0, b1, b2, b3 = payload[1:5]
                w = 1 + (((b1 & 0x3F) << 8) | b0)
                h = 1 + (((b3 & 0xF) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6))
                return w, h
            pos += 8 + clen + (clen & 1)
    i = 2
    n = len(data)
    while i < n - 9:
        if data[i] != 0xFF:
            i += 1
            continue
        marker = data[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack(">HH", data[i + 5 : i + 9])
            return w, h
        if i + 4 > n:
            break
        length = struct.unpack(">H", data[i + 2 : i + 4])[0]
        i += 2 + length
    return None


def get_json(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "ignore"))


def clean_title(raw):
    t = html_mod.unescape(str(raw or "")).strip()
    t = re.sub(r"\s*\((?:novel|Star Trek[^)]*|#\d+[^)]*)\)\s*$", "", t, flags=re.I).strip()
    t = re.sub(r"^Star Trek:\s*(?:The Next Generation:\s*|Deep Space Nine:\s*|Voyager:\s*)?", "", t, flags=re.I).strip()
    t = re.sub(r"\s+", " ", t)
    return t


def parse_docsavage_gallery_titles():
    p = get_json("https://docsavage.org/wp-json/wp/v2/pages/7612")
    html = (p.get("content") or {}).get("rendered") or ""
    # Print a 600-char snippet around b_001.jpg so we see the exact HTML structure!
    idx = html.find("b_001.jpg")
    if idx >= 0:
        print("Gallery HTML around b_001.jpg:", repr(html[max(0, idx - 200) : idx + 450]))
    # Match <dl class="gallery-item"> or <figure class="gallery-item"> blocks
    by_url = {}
    for block in re.findall(r"<(?:dl|figure)[^>]*class=[\"'][^\"']*gallery-item[^\"']*[\"'][^>]*>.*?</(?:dl|figure)>", html, flags=re.I | re.S):
        m_u = re.search(r'href=["\'](https?://docsavage\.org/wp-content/uploads/[^"\']+\.(?:jpg|jpeg|png))["\']', block, re.I)
        m_c = re.search(r"<(?:dd|figcaption)[^>]*>(.*?)</(?:dd|figcaption)>", block, re.I | re.S)
        if m_u and m_c:
            txt = html_mod.unescape(re.sub(r"<[^>]+>", " ", m_c.group(1)))
            txt = re.sub(r"\s+", " ", txt).strip()
            by_url[m_u.group(1)] = txt
    print(f"Parsed {len(by_url)} gallery captions from page 7612; sample={list(by_url.items())[:5]}")
    return by_url


def fetch_star_trek():
    ma_pages = [
        "Star_Trek_(Bantam)",
        "Star_Trek_Logs",
        "Star_Trek:_The_Original_Series_(Pocket)",
        "Star_Trek:_The_Next_Generation_(Pocket)",
    ]
    skip_words = (
        "category:", "memory alpha", "wikipedia", "template:", "file:", "portal:",
        "pocket books", "bantam books", "ballantine", "simon & schuster", "gallery books",
        "paramount", "cbs", "gene roddenberry", "(production)", "timeline", "canon",
        "audiobook", "omnibus", "compendium", "calendar", "handbook", "manual",
        "encyclopedia", "chronology", "magazine", "comics", "gold key", "titan books",
        "corgi", "random house", "december ", "january ", "february ", "march ",
        "april ", "may ", "june ", "july ", "august ", "september ", "october ", "november ",
        "star trek: the original series", "star trek: the next generation",
        "star trek: deep space nine", "star trek: voyager", "star trek: enterprise",
        "star trek (bantam)", "star trek logs", "alternate reality", "mirror universe",
    )
    ma_titles = []
    seen_ma = set()
    for mp in ma_pages:
        try:
            u = f"https://memory-alpha.fandom.com/api.php?action=parse&page={urllib.parse.quote(mp)}&prop=links&format=json"
            d = get_json(u)
            for lk in (d.get("parse") or {}).get("links") or []:
                if lk.get("ns", 0) != 0:
                    continue
                pt = str(lk.get("*") or "").strip()
                if not pt or pt.lower() in seen_ma or any(sw in pt.lower() for sw in skip_words):
                    continue
                if re.match(r"^\d{4}$", pt):
                    continue
                seen_ma.add(pt.lower())
                ma_titles.append((mp, pt))
        except Exception as e:
            print("MA links err:", e)

    cands = []
    seen_titles = set()
    for i in range(0, len(ma_titles), 50):
        batch = ma_titles[i : i + 50]
        title_map = {t: src_p for src_p, t in batch}
        u = (
            "https://memory-alpha.fandom.com/api.php?action=query&prop=pageimages"
            "&piprop=original|thumbnail&pithumbsize=600&format=json&titles="
            + urllib.parse.quote("|".join(t for _, t in batch))
        )
        try:
            d = get_json(u)
            for pid, pinfo in ((d.get("query") or {}).get("pages") or {}).items():
                if str(pid).startswith("-"):
                    continue
                orig = pinfo.get("original") or pinfo.get("thumbnail") or {}
                src = orig.get("source") or ""
                w = int(orig.get("width") or 0)
                h = int(orig.get("height") or 0)
                if not src or w < 180 or h < 280:
                    continue
                ratio = h / float(w)
                if ratio < 1.45 or ratio > 1.84:
                    continue
                raw_t = pinfo.get("title") or ""
                src_p = title_map.get(raw_t, "")
                pub = "Bantam" if "Bantam" in src_p else ("Ballantine" if "Logs" in src_p else "Pocket Books")
                ct = clean_title(raw_t) or raw_t.strip()
                tk = re.sub(r"[^a-z0-9]+", "", ct.lower())
                if not tk or tk in seen_titles:
                    continue
                seen_titles.add(tk)
                cands.append({
                    "title": ct,
                    "author": "Star Trek",
                    "year": "",
                    "publisher": pub,
                    "series": "Star Trek",
                    "url": src,
                    "width": w,
                    "height": h,
                })
        except Exception as e:
            print("MA batch err:", e)

    print(f"Memory Alpha Star Trek candidates: {len(cands)}; sample={cands[:3]}")
    if cands:
        # Test downloading the first 3 to see exact HTTP status, content-type, and bytes!
        for sample in cands[:3]:
            try:
                req = urllib.request.Request(sample["url"], headers=UA)
                with urllib.request.urlopen(req, timeout=10) as r:
                    b = r.read()
                    print("  Sample test:", r.status, r.headers.get("Content-Type"), len(b), img_dims(b), sample["url"][:80])
            except Exception as e:
                print("  Sample test ERR:", e, sample["url"][:80])

    def verify_one(it):
        try:
            req = urllib.request.Request(it["url"], headers=UA)
            with urllib.request.urlopen(req, timeout=12) as r:
                if r.status != 200:
                    return None
                b = r.read()
            if len(b) < 7000:
                return None
            dims = img_dims(b) or (it["width"], it["height"])
            w, h = dims
            if w < 180 or h < 280 or not (1.45 <= h / float(w) <= 1.84):
                return None
            it["width"], it["height"] = w, h
            return it
        except Exception:
            return None

    out = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool:
        for res in pool.map(verify_one, cands):
            if res:
                out.append(res)
    print(f"Verified Star Trek flat covers: {len(out)}")
    return out


def main():
    path = os.path.join(ROOT, "public", "data", "delrey-paperbacks.json")
    data = json.load(open(path, encoding="utf-8"))
    books = [b for b in data.get("books", []) if b.get("series") != "Star Trek"]

    cap_by_url = parse_docsavage_gallery_titles()
    updated_ds = 0
    for b in books:
        if b.get("series") == "Doc Savage" and b.get("url") in cap_by_url:
            cap = cap_by_url[b["url"]]
            # Strip leading "#1" or "001" if present
            cleaned = re.sub(r"^(?:Bantam\s*)?#?\s*0*\d+(?:\s*/\s*\d+)?[\s.:–—-]+", "", cap, flags=re.I).strip()
            if cleaned:
                b["title"] = cleaned
                updated_ds += 1
    print(f"Updated {updated_ds} Doc Savage titles from gallery captions")

    st_books = fetch_star_trek()
    combined = books + st_books

    counts = {}
    for b in combined:
        cat = b.get("series") or b.get("publisher") or "Other"
        counts[cat] = counts.get(cat, 0) + 1

    data["books"] = combined
    data["meta"].update({
        "version": "2.2",
        "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
        "categories": counts,
        "totalBooks": len(combined),
    })
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"\n=== UPDATED PAPERBACK CATALOG ({len(combined)} total verified flat covers) ===")
    for k, v in sorted(counts.items()):
        print(f"  • {k:18s}: {v:4d} covers")


if __name__ == "__main__":
    main()
