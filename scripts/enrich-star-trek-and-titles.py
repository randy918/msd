#!/usr/bin/env python3
"""
Enriches public/data/delrey-paperbacks.json:
  1. Fetches real Bantam book titles for all 124 Doc Savage covers from docsavage.org WP media/pages
  2. Recovers any remaining Warner Paperback Library 'The Avenger' covers (#11, #12, #15, #31, #33)
  3. Adds verified flat Star Trek paperback covers from BOTH Open Library (Bantam, Ballantine, Pocket Books
     with exact author + year) AND Memory Alpha's curated novel cover scans!
"""

import concurrent.futures
import html as html_mod
import json
import os
import re
import struct
import urllib.parse
import urllib.request
from datetime import datetime

# Request JPEG/PNG first so CDNs (like Wikia/Fandom) serve standard JPEG/PNG instead of AVIF!
UA = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "image/jpeg,image/png,*/*;q=0.8",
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


def enrich_doc_savage_titles(books):
    # Fetch WP media metadata for b_001..omni13 from docsavage.org
    url_to_title = {}
    for search_term in ("b_0", "b_1", "omni"):
        for page in (1, 2):
            try:
                u = f"https://docsavage.org/wp-json/wp/v2/media?search={search_term}&per_page=100&page={page}&_fields=source_url,title,caption,alt_text"
                items = get_json(u)
                if not isinstance(items, list) or not items:
                    break
                for m in items:
                    su = m.get("source_url") or ""
                    cap = html_mod.unescape(re.sub(r"<[^>]+>", " ", (m.get("caption") or {}).get("rendered") or "")).strip()
                    alt = html_mod.unescape(m.get("alt_text") or "").strip()
                    ttl = html_mod.unescape((m.get("title") or {}).get("rendered") or "").strip()
                    best = alt or cap or ttl
                    best = re.sub(r"\s+", " ", best).strip(" -–—.")
                    if su and best and not re.match(r"^(b_\d+|omni\d+)$", best, re.I):
                        url_to_title[su] = best
            except Exception:
                break

    updated = 0
    for b in books:
        if b.get("series") == "Doc Savage" and b.get("url") in url_to_title:
            raw = url_to_title[b["url"]]
            # Strip leading number like "001 - " or "#1 "
            cleaned = re.sub(r"^(?:Bantam\s*)?#?0*\d+(?:/\d+)?[\s.:–—-]+", "", raw, flags=re.I).strip()
            if cleaned and len(cleaned) >= 3:
                b["title"] = cleaned
                updated += 1
    print(f"Doc Savage enriched titles from WP media: {updated}")


def recover_missing_avengers():
    missing = [
        (11, "River of Ice", 1973),
        (12, "The Flame Breathers", 1973),
        (15, "House of Death", 1973),
        (31, "The Cartoon Crimes", 1974),
        (33, "The Blood Countess", 1975),
    ]
    found = []
    for num, title, yr in missing:
        for q in [f'"{title}"', f'Avenger "{title}"', f'"{title}" Robeson', f'"{title}" Goulart']:
            try:
                u = "https://openlibrary.org/search.json?q=" + urllib.parse.quote(q) + "&fields=title,author_name,cover_i,editions,editions.cover_i,editions.publisher&limit=10"
                d = get_json(u)
                cids = []
                for doc in d.get("docs") or []:
                    authors = " ".join(doc.get("author_name") or []).lower()
                    dt = (doc.get("title") or "").lower()
                    if not any(k in authors or k in dt for k in ("robeson", "ernst", "goulart", "avenger")):
                        continue
                    for ed in (doc.get("editions") or {}).get("docs") or []:
                        if ed.get("cover_i"):
                            cids.append(ed.get("cover_i"))
                    if doc.get("cover_i"):
                        cids.append(doc.get("cover_i"))
                hit = None
                for cid in cids:
                    cu = f"https://covers.openlibrary.org/b/id/{cid}-L.jpg"
                    req = urllib.request.Request(cu, headers=UA)
                    with urllib.request.urlopen(req, timeout=10) as r:
                        data = r.read()
                    dims = img_dims(data)
                    if dims and dims[0] >= 200 and dims[1] >= 320 and 1.38 <= dims[1] / dims[0] <= 1.88:
                        hit = {
                            "title": title,
                            "author": "Kenneth Robeson",
                            "year": yr,
                            "publisher": "Warner Paperback",
                            "series": "The Avenger",
                            "seriesNum": num,
                            "width": dims[0],
                            "height": dims[1],
                            "url": cu,
                        }
                        break
                if hit:
                    found.append(hit)
                    break
            except Exception:
                pass
    print(f"Recovered additional Avenger covers: {len(found)}")
    return found


def fetch_star_trek_covers():
    cands = []
    seen_titles = set()

    # Source A: Open Library Star Trek Bantam, Ballantine Logs, & Pocket Books paperbacks (with real year & author!)
    ol_queries = [
        'title:("Star Trek") AND publisher:("Bantam" OR "Ballantine" OR "Pocket")',
        'subject:("Captain Kirk" OR "Spock" OR "Starship Enterprise" OR "Star Trek") AND publisher:("Bantam" OR "Pocket" OR "Ballantine")',
    ]
    seen_cids = set()
    for q in ol_queries:
        for page in (1, 2, 3):
            try:
                u = (
                    "https://openlibrary.org/search.json?q="
                    + urllib.parse.quote(q)
                    + "&fields=title,author_name,first_publish_year,editions,editions.title,"
                      "editions.publish_year,editions.publisher,editions.cover_i,editions.isbn"
                    f"&limit=100&page={page}"
                )
                d = get_json(u)
                docs = d.get("docs") or []
                if not docs:
                    break
                for doc in docs:
                    author = (doc.get("author_name") or [""])[0]
                    fyr = doc.get("first_publish_year")
                    for ed in (doc.get("editions") or {}).get("docs") or []:
                        cid = ed.get("cover_i")
                        if not cid or cid in seen_cids:
                            continue
                        pubs = " ".join(ed.get("publisher") or []).lower()
                        if not any(p in pubs for p in ("bantam", "ballantine", "pocket", "del rey")):
                            continue
                        yrs = [y for y in (ed.get("publish_year") or []) if isinstance(y, int) and 1967 <= y <= 1998]
                        yr = min(yrs) if yrs else (fyr if isinstance(fyr, int) and 1967 <= fyr <= 1998 else "")
                        if not yr:
                            continue
                        raw_t = ed.get("title") or doc.get("title") or ""
                        if any(bad in raw_t.lower() for bad in ("calendar", "manual", "encyclopedia", "omnibus", "boxed", "compendium", "concordance", "blueprint", "quiz", "puzzle", "trivia", "cookbook")):
                            continue
                        ct = clean_title(raw_t) or raw_t.strip()
                        if not ct or len(ct) > 62:
                            continue
                        tk = re.sub(r"[^a-z0-9]+", "", ct.lower())
                        if tk in seen_titles:
                            continue
                        seen_cids.add(cid)
                        seen_titles.add(tk)
                        cands.append({
                            "title": ct,
                            "author": author,
                            "year": yr,
                            "publisher": "Bantam" if "bantam" in pubs else ("Ballantine" if "ballantine" in pubs else "Pocket Books"),
                            "series": "Star Trek",
                            "url": f"https://covers.openlibrary.org/b/id/{cid}-L.jpg",
                        })
            except Exception:
                break

    # Source B: Memory Alpha Bantam + Logs + Pocket TOS curated flat novel covers (native /revision/latest scan!)
    ma_pages = [
        "Star_Trek_(Bantam)",
        "Star_Trek_Logs",
        "Star_Trek:_The_Original_Series_(Pocket)",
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
                ma_titles.append(pt)
        except Exception:
            pass

    for i in range(0, len(ma_titles), 50):
        batch = ma_titles[i : i + 50]
        u = (
            "https://memory-alpha.fandom.com/api.php?action=query&prop=pageimages"
            "&piprop=original|thumbnail&pithumbsize=600&format=json&titles="
            + urllib.parse.quote("|".join(batch))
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
                if not src or w < 200 or h < 320:
                    continue
                ratio = h / float(w)
                if ratio < 1.46 or ratio > 1.82:
                    continue
                raw_t = pinfo.get("title") or ""
                ct = clean_title(raw_t) or raw_t.strip()
                tk = re.sub(r"[^a-z0-9]+", "", ct.lower())
                if not tk or tk in seen_titles:
                    continue
                seen_titles.add(tk)
                cands.append({
                    "title": ct,
                    "author": "",
                    "year": "",
                    "publisher": "Pocket Books",
                    "series": "Star Trek",
                    "url": src,
                    "known_dims": (w, h),
                })
        except Exception:
            pass

    print(f"Star Trek combined candidates (Open Library + Memory Alpha): {len(cands)}")

    def check_st(item):
        try:
            req = urllib.request.Request(item["url"], headers=UA)
            with urllib.request.urlopen(req, timeout=12) as r:
                if r.status != 200:
                    return None
                data = r.read()
            if len(data) < 10000:
                return None
            dims = img_dims(data) or item.get("known_dims")
            if not dims:
                return None
            w, h = dims
            if w < 200 or h < 320 or not (1.45 <= h / float(w) <= 1.84):
                return None
            return {
                "title": item["title"],
                "author": item.get("author") or "Star Trek",
                "year": item.get("year") or "",
                "publisher": item["publisher"],
                "series": "Star Trek",
                "width": w,
                "height": h,
                "url": item["url"],
            }
        except Exception:
            return None

    verified_st = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=28) as pool:
        for res in pool.map(check_st, cands):
            if res:
                verified_st.append(res)
    print(f"Verified flat Star Trek paperback covers: {len(verified_st)}")
    return verified_st


def main():
    path = os.path.join(ROOT, "public", "data", "delrey-paperbacks.json")
    data = json.load(open(path, encoding="utf-8"))
    books = [b for b in data.get("books", []) if b.get("series") != "Star Trek"]

    enrich_doc_savage_titles(books)
    extra_av = recover_missing_avengers()
    st_books = fetch_star_trek_covers()

    combined = books + extra_av + st_books
    by_unique = {}
    for b in combined:
        grp = b.get("series") or b.get("publisher") or "pb"
        snum = b.get("seriesNum")
        if b.get("series") in ("Doc Savage", "The Avenger") and snum is not None:
            key = f"{b['series']}::#{snum}"
        else:
            t_clean = re.sub(r"[^a-z0-9]+", "", str(b.get("title") or "").lower().replace("&", "and"))
            key = f"{grp}::{t_clean}"
        prev = by_unique.get(key)
        if prev is None or (b.get("width", 0) * b.get("height", 0)) > (prev.get("width", 0) * prev.get("height", 0)):
            by_unique[key] = b

    final_books = sorted(
        by_unique.values(),
        key=lambda x: (
            str(x.get("series") or x.get("publisher") or ""),
            int(x.get("seriesNum") or 9999),
            str(x.get("title") or "").lower(),
        ),
    )

    counts = {}
    for b in final_books:
        cat = b.get("series") or b.get("publisher") or "Other"
        counts[cat] = counts.get(cat, 0) + 1

    data["books"] = final_books
    data["meta"].update({
        "version": "2.1",
        "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
        "categories": counts,
        "totalBooks": len(final_books),
    })
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"\n=== ENRICHED PAPERBACK SUMMARY ({len(final_books)} total verified flat covers) ===")
    for k, v in sorted(counts.items()):
        print(f"  • {k:18s}: {v:4d} covers")


if __name__ == "__main__":
    main()
