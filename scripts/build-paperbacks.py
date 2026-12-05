#!/usr/bin/env python3
"""
Builds public/data/delrey-paperbacks.json — Expanded Classic Flat Paperback Cover Pool:
  1. Del Rey / Ballantine SF & Fantasy (1975–1980) — 231 verified covers
  2. Ace Sci-Fi & Fantasy (1975–1980) — verified flat mass-market covers
  3. Complete Bantam Doc Savage paperback cover series (largely James Bama + Pfeiffer, Vallejo, Larkin, Omnibus)
  4. The Avenger paperback reprint & revival series (#1–#36, Warner Paperback Library, Peter Caras & George Gross)
  5. Star Trek paperback novels (Bantam 1967–1981, Ballantine Logs, & Pocket Books TOS/TNG flat covers)

Every single cover URL is verified HTTP 200 and checked for crisp resolution and
true flat paperback front-cover aspect ratio (rejecting square audiobooks, wide
spine+back wraparounds, tiny thumbnails, and broken placeholders).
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

UA = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

AVENGER_36 = [
    (1, "Justice, Inc.", 1972),
    (2, "The Yellow Hoard", 1972),
    (3, "The Sky Walker", 1972),
    (4, "The Devil's Horns", 1972),
    (5, "The Frosted Death", 1972),
    (6, "The Blood Ring", 1972),
    (7, "Stockholders in Death", 1972),
    (8, "The Glass Mountain", 1973),
    (9, "Tuned for Murder", 1973),
    (10, "The Smiling Dogs", 1973),
    (11, "River of Ice", 1973),
    (12, "The Flame Breathers", 1973),
    (13, "Murder on Wheels", 1973),
    (14, "Three Gold Crowns", 1973),
    (15, "House of Death", 1973),
    (16, "The Hate Master", 1973),
    (17, "Nevlo", 1973),
    (18, "Death in Slow Motion", 1973),
    (19, "Pictures of Death", 1973),
    (20, "The Green Killer", 1974),
    (21, "The Happy Killers", 1974),
    (22, "The Black Death", 1974),
    (23, "The Wilder Curse", 1974),
    (24, "Midnight Murder", 1974),
    (25, "The Man from Atlantis", 1974),
    (26, "Red Moon", 1974),
    (27, "The Purple Zombie", 1974),
    (28, "Dr. Time", 1974),
    (29, "The Nightwitch Devil", 1974),
    (30, "Black Chariots", 1974),
    (31, "The Cartoon Crimes", 1974),
    (32, "The Death Machine", 1975),
    (33, "The Blood Countess", 1975),
    (34, "The Glass Man", 1975),
    (35, "The Iron Skull", 1975),
    (36, "Demon Island", 1975),
]


def img_dims(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) >= 24:
        w, h = struct.unpack(">II", data[16:24])
        return w, h
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP" and len(data) >= 30:
        if data[12:16] == b"VP8 ":
            w, h = struct.unpack("<HH", data[26:30])
            return w & 0x3FFF, h & 0x3FFF
        if data[12:16] == b"VP8L":
            b0, b1, b2, b3 = data[21:25]
            w = 1 + (((b1 & 0x3F) << 8) | b0)
            h = 1 + (((b3 & 0xF) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6))
            return w, h
        if data[12:16] == b"VP8X" and len(data) >= 30:
            w = 1 + int.from_bytes(data[24:27], "little")
            h = 1 + int.from_bytes(data[27:30], "little")
            return w, h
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


def clean_book_title(raw):
    t = html_mod.unescape(str(raw or "")).strip()
    t = re.sub(r"\s*\([^)]*(?:#\d+|novel|Star Trek|Doc Savage|Avenger)[^)]*\)\s*$", "", t, flags=re.I).strip()
    t = re.sub(r"\s+", " ", t)
    return t


def norm_key(prefix, title):
    base = re.sub(r"[^a-z0-9]+", "", str(title or "").lower().replace("&", "and"))
    return f"{prefix}::{base}"


def verify_cover(item):
    url = item["url"]
    min_w = item.get("min_w", 240)
    min_h = item.get("min_h", 390)
    min_bytes = item.get("min_bytes", 14000)
    min_ratio = item.get("min_ratio", 1.44)
    max_ratio = item.get("max_ratio", 1.84)
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=12) as resp:
            if resp.status != 200:
                return None
            data = resp.read()
        if len(data) < min_bytes:
            return None
        dims = img_dims(data)
        if not dims:
            return None
        w, h = dims
        if w < min_w or h < min_h:
            return None
        ratio = h / float(w)
        if ratio < min_ratio or ratio > max_ratio:
            return None
        out = {
            "title": item["title"],
            "author": item.get("author") or "",
            "year": item.get("year") or "",
            "publisher": item["publisher"],
            "width": w,
            "height": h,
            "url": url,
        }
        if item.get("series"):
            out["series"] = item["series"]
        if item.get("seriesNum") is not None:
            out["seriesNum"] = item["seriesNum"]
        if item.get("isbn"):
            out["isbn"] = item["isbn"]
        return out
    except Exception:
        return None


# ── 1. ACE SCI-FI & FANTASY (1975–1980) ──
def fetch_ace_candidates():
    queries = [
        'publisher:("Ace" OR "Ace Books") AND subject:("Science fiction" OR "Fantasy") AND publish_year:[1975 TO 1980]',
        'isbn:0441* AND subject:("Science fiction" OR "Fantasy" OR "Space warfare" OR "Life on other planets") AND publish_year:[1975 TO 1980]',
    ]
    seen_titles = set()
    seen_cids = set()
    cands = []
    for q in queries:
        for page in (1, 2, 3, 4):
            u = (
                "https://openlibrary.org/search.json?q="
                + urllib.parse.quote(q)
                + "&fields=key,title,author_name,editions,editions.key,editions.title,"
                  "editions.publish_year,editions.publisher,editions.cover_i,editions.isbn"
                f"&limit=100&page={page}"
            )
            try:
                d = get_json(u)
            except Exception:
                break
            docs = d.get("docs") or []
            if not docs:
                break
            for doc in docs:
                author = (doc.get("author_name") or [""])[0]
                for ed in (doc.get("editions") or {}).get("docs") or []:
                    cid = ed.get("cover_i")
                    if not cid or cid in seen_cids:
                        continue
                    yrs = [y for y in (ed.get("publish_year") or []) if isinstance(y, int) and 1975 <= y <= 1980]
                    if not yrs:
                        continue
                    pubs = " ".join(ed.get("publisher") or []).lower()
                    isbns = [str(x) for x in (ed.get("isbn") or [])]
                    is_ace = "ace" in pubs or "charter" in pubs or any(x.startswith(("0441", "9780441")) for x in isbns)
                    if not is_ace:
                        continue
                    title = clean_book_title(ed.get("title") or doc.get("title") or "")
                    if not title or len(title) > 65:
                        continue
                    # Skip Sherlock Holmes / Dracula / non-SF classics if pulled by generic 0441
                    if any(skip in title.lower() for skip in ("study in scarlet", "sherlock", "crossword", "cartoons")):
                        continue
                    tk = norm_key("ace", title)
                    if tk in seen_titles:
                        continue
                    seen_cids.add(cid)
                    seen_titles.add(tk)
                    cands.append({
                        "title": title,
                        "author": author,
                        "year": min(yrs),
                        "publisher": "Ace",
                        "isbn": next((x for x in isbns if len(x) == 10), ""),
                        "url": f"https://covers.openlibrary.org/b/id/{cid}-L.jpg",
                        "min_w": 250,
                        "min_h": 410,
                        "min_bytes": 16000,
                    })
    print(f"Ace 1975–1980 raw candidates: {len(cands)}")
    return cands


# ── 2. COMPLETE BANTAM DOC SAVAGE SERIES (DOCSAVAGE.ORG GALLERY + OPEN LIBRARY) ──
def fetch_doc_savage_candidates():
    cands = []
    seen_nums = set()
    # Parse Hidalgo Trading Co. official Bantam Cover Gallery (page 7612)
    try:
        p = get_json("https://docsavage.org/wp-json/wp/v2/pages/7612")
        html = (p.get("content") or {}).get("rendered") or ""
        # Match anchors / captions around full-size cover images (skip -150x150 thumbnails)
        # Look for patterns like <a href="https://docsavage.org/wp-content/uploads/.../b_001.jpg">...</a>
        # Also parse nearby captions or alt text for title & number
        blocks = re.split(r"(<figure\b.*?</figure>|<dl\b.*?</dl>|<a\b[^>]*href=[\"'][^\"']+\.jpg[\"'][^>]*>.*?</a>)", html, flags=re.I | re.S)
        full_imgs = []
        for m in re.finditer(r'href=["\'](https?://docsavage\.org/wp-content/uploads/[^"\']+\.(?:jpg|jpeg|png))["\']', html, re.I):
            u = m.group(1)
            if re.search(r"-\d+x\d+\.", u):
                continue
            if u not in [x[0] for x in full_imgs]:
                # Grab snippet of surrounding HTML (up to 450 chars after) for caption/title
                ctx = html[max(0, m.start() - 150) : min(len(html), m.end() + 500)]
                full_imgs.append((u, ctx))

        print(f"DocSavage.org Bantam gallery full-size links found: {len(full_imgs)}")
        for idx, (img_u, ctx) in enumerate(full_imgs, 1):
            fname = img_u.rsplit("/", 1)[-1].rsplit(".", 1)[0]
            # Strip HTML tags from ctx to see caption
            plain = html_mod.unescape(re.sub(r"<[^>]+>", " ", ctx))
            plain = re.sub(r"\s+", " ", plain).strip()
            # Extract Bantam number from filename like b_001, b_096, b_omni01, etc.
            num_m = re.search(r"b_0*(\d+)", fname, re.I)
            omni_m = re.search(r"omni[_-]*0*(\d+)", fname, re.I)
            seq_num = int(num_m.group(1)) if num_m else (126 + int(omni_m.group(1)) if omni_m else idx)

            # Try to extract title from caption near the link
            cap_m = re.search(r"#\s*0*" + str(seq_num) + r"\b[:.\s-]*([A-Za-z0-9'\",/& -]{3,55})", plain)
            title = ""
            if cap_m:
                title = cap_m.group(1).strip(" -–—.,")
            if not title:
                # Fallback: check figcaption in ctx
                fc = re.search(r"<figcaption[^>]*>(.*?)</figcaption>", ctx, re.I | re.S)
                if fc:
                    ft = html_mod.unescape(re.sub(r"<[^>]+>", " ", fc.group(1))).strip()
                    ft = re.sub(r"^\s*#?\d+[\s.:-]+", "", ft).strip()
                    if 2 <= len(ft) <= 65:
                        title = ft
            if not title:
                title = f"Doc Savage #{seq_num}" if seq_num <= 126 else f"Doc Savage Omnibus #{seq_num - 126}"

            # Estimate Bantam publication year (1964 for #1 .. 1990 for Omnibus #13)
            if seq_num <= 67:
                est_yr = 1964 + min(8, (seq_num - 1) // 9)
            elif seq_num <= 96:
                est_yr = 1972 + min(7, (seq_num - 68) // 4)
            elif seq_num <= 126:
                est_yr = 1980 + min(5, (seq_num - 97) // 6)
            else:
                est_yr = 1986 + min(4, (seq_num - 127) // 3)

            seen_nums.add(seq_num)
            cands.append({
                "title": title,
                "author": "Kenneth Robeson",
                "year": est_yr,
                "publisher": "Bantam",
                "series": "Doc Savage",
                "seriesNum": seq_num,
                "url": img_u,
                "min_w": 200,
                "min_h": 320,
                "min_bytes": 10000,
                "min_ratio": 1.40,
                "max_ratio": 1.86,
            })
    except Exception as e:
        print("DocSavage gallery parse err:", e)

    return cands


# ── 3. THE AVENGER (#1–#36 WARNER PAPERBACK LIBRARY) ──
def fetch_avenger_candidates():
    cands = []
    seen_cids = set()
    # First check consecutive Open Library covers around 6920695..6920820 + per-title search!
    for num, title, yr in AVENGER_36:
        queries = [
            f'title:"{title}" author:"Kenneth Robeson"',
            f'title:"{title}" "Avenger"',
        ]
        if num >= 25:
            queries.append(f'title:"{title}" author:"Ron Goulart"')
        best_cids = []
        for q in queries:
            try:
                u = (
                    "https://openlibrary.org/search.json?q="
                    + urllib.parse.quote(q)
                    + "&fields=title,cover_i,editions,editions.cover_i,editions.publisher,editions.publish_year&limit=8"
                )
                d = get_json(u)
                for doc in d.get("docs") or []:
                    for ed in (doc.get("editions") or {}).get("docs") or []:
                        ecid = ed.get("cover_i")
                        pubs = " ".join(ed.get("publisher") or []).lower()
                        eyrs = ed.get("publish_year") or []
                        if ecid:
                            # Strongly prefer 1972-1976 Warner / Paperback Library editions!
                            prio = 0 if ("warner" in pubs or "paperback library" in pubs or any(1971 <= int(y) <= 1978 for y in eyrs if str(y).isdigit())) else 1
                            best_cids.append((prio, ecid))
                    if doc.get("cover_i"):
                        best_cids.append((2, doc.get("cover_i")))
            except Exception:
                pass
            if best_cids:
                break
        best_cids.sort(key=lambda x: x[0])
        for _, cid in best_cids:
            if cid in seen_cids:
                continue
            seen_cids.add(cid)
            cands.append({
                "title": title,
                "author": "Kenneth Robeson",
                "year": yr,
                "publisher": "Warner Paperback",
                "series": "The Avenger",
                "seriesNum": num,
                "url": f"https://covers.openlibrary.org/b/id/{cid}-L.jpg",
                "min_w": 220,
                "min_h": 350,
                "min_bytes": 12000,
                "min_ratio": 1.42,
                "max_ratio": 1.85,
            })
            break
    print(f"The Avenger (#1–#36) raw candidates matched: {len(cands)}/36")
    return cands


# ── 4. STAR TREK PAPERBACK NOVELS (MEMORY ALPHA CURATED COVERS + OPEN LIBRARY) ──
def fetch_star_trek_candidates():
    titles_to_fetch = []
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
    seen_page_titles = set()
    for mp in ma_pages:
        try:
            u = f"https://memory-alpha.fandom.com/api.php?action=parse&page={urllib.parse.quote(mp)}&prop=links&format=json"
            d = get_json(u)
            for lk in (d.get("parse") or {}).get("links") or []:
                if lk.get("ns", 0) != 0:
                    continue
                pt = str(lk.get("*") or "").strip()
                if not pt or pt.lower() in seen_page_titles:
                    continue
                if any(sw in pt.lower() for sw in skip_words):
                    continue
                if re.match(r"^\d{4}$", pt):
                    continue
                seen_page_titles.add(pt.lower())
                titles_to_fetch.append(pt)
        except Exception as e:
            print(f"MA parse err {mp}: {e}")

    print(f"Memory Alpha candidate Star Trek novel pages: {len(titles_to_fetch)}")
    cands = []
    # Query pageimages in batches of 50 (super fast MediaWiki API!)
    for i in range(0, len(titles_to_fetch), 50):
        batch = titles_to_fetch[i : i + 50]
        joined = "|".join(batch)
        u = (
            "https://memory-alpha.fandom.com/api.php?action=query&prop=pageimages|revisions"
            "&piprop=thumbnail&pithumbsize=900&rvprop=content&rvsection=0&format=json&titles="
            + urllib.parse.quote(joined)
        )
        try:
            # Simpler fast query: pageimages only (50 per request works without rvlimit=1 restriction!)
            u_fast = (
                "https://memory-alpha.fandom.com/api.php?action=query&prop=pageimages"
                "&piprop=thumbnail&pithumbsize=900&format=json&titles="
                + urllib.parse.quote(joined)
            )
            d = get_json(u_fast)
            pages = (d.get("query") or {}).get("pages") or {}
            for pid, pinfo in pages.items():
                if str(pid).startswith("-"):
                    continue
                thumb = (pinfo.get("thumbnail") or {}).get("source") or ""
                w = int((pinfo.get("thumbnail") or {}).get("width") or 0)
                h = int((pinfo.get("thumbnail") or {}).get("height") or 0)
                if not thumb or w < 220 or h < 360:
                    continue
                ratio = h / float(w)
                # Strict flat mass-market paperback cover ratio — automatically rejects episode screenshots (4:3 / 16:9) & headshots!
                if ratio < 1.46 or ratio > 1.82:
                    continue
                raw_t = pinfo.get("title") or ""
                clean_t = clean_book_title(raw_t)
                cands.append({
                    "title": clean_t,
                    "author": "Star Trek",
                    "year": "",
                    "publisher": "Star Trek",
                    "series": "Star Trek",
                    "url": thumb,
                    "min_w": 220,
                    "min_h": 360,
                    "min_bytes": 12000,
                    "min_ratio": 1.46,
                    "max_ratio": 1.82,
                })
        except Exception as e:
            print("MA batch err:", e)

    print(f"Memory Alpha aspect-filtered Star Trek flat covers: {len(cands)}")
    return cands


def main():
    out_path = os.path.join(ROOT, "public", "data", "delrey-paperbacks.json")
    existing_data = json.load(open(out_path, encoding="utf-8"))
    delrey_books = [
        b for b in (existing_data.get("books") or [])
        if b.get("publisher", "Del Rey") == "Del Rey"
    ]
    print(f"Preserving {len(delrey_books)} verified 1975–1980 Del Rey paperbacks")

    ace_cands = fetch_ace_candidates()
    doc_cands = fetch_doc_savage_candidates()
    avg_cands = fetch_avenger_candidates()
    trk_cands = fetch_star_trek_candidates()

    all_cands = ace_cands + doc_cands + avg_cands + trk_cands
    print(f"Verifying {len(all_cands)} new paperback cover candidates across 28 workers...")

    verified_new = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=28) as pool:
        for res in pool.map(verify_cover, all_cands):
            if res:
                verified_new.append(res)

    # Combine & deduplicate cleanly (keeping Doc Savage, The Avenger, Star Trek, Ace, and Del Rey distinct)
    combined = list(delrey_books) + verified_new
    by_unique = {}
    for b in combined:
        grp = b.get("series") or b.get("publisher") or "pb"
        snum = b.get("seriesNum")
        if b.get("series") in ("Doc Savage", "The Avenger") and snum is not None:
            key = f"{b['series']}::#{snum}"
        else:
            key = norm_key(grp, b.get("title", ""))
        prev = by_unique.get(key)
        if prev is None or (b.get("width", 0) * b.get("height", 0)) > (prev.get("width", 0) * prev.get("height", 0)):
            by_unique[key] = b

    final_books = sorted(
        by_unique.values(),
        key=lambda x: (
            str(x.get("publisher") or ""),
            str(x.get("series") or ""),
            int(x.get("seriesNum") or 9999),
            str(x.get("title") or "").lower(),
        ),
    )

    counts = {}
    for b in final_books:
        cat = b.get("series") or b.get("publisher") or "Other"
        counts[cat] = counts.get(cat, 0) + 1

    payload = {
        "meta": {
            "version": "2.0",
            "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
            "categories": counts,
            "totalBooks": len(final_books),
            "description": "Verified flat mass-market paperback front covers: 1975-1980 Del Rey & Ace SF/Fantasy, Complete Bantam Doc Savage, Warner Paperback Library The Avenger, and Star Trek novels.",
        },
        "books": final_books,
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"\n=== FINAL PAPERBACK CATALOG SUMMARY ({len(final_books)} books) ===")
    for k, v in counts.items():
        print(f"  • {k:20s}: {v:4d} verified flat covers")


if __name__ == "__main__":
    main()
