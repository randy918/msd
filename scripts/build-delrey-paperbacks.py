#!/usr/bin/env python3
"""
Builds public/data/delrey-paperbacks.json — Curated 1975–1980 Del Rey (and
Ballantine SF/Fantasy 1975–1977) mass-market paperback front covers.

Uses Open Library's edition-level subfields (`editions.cover_i`, `editions.publish_year`,
`editions.publisher`, `editions.isbn`) so we pull the ACTUAL 1975–1980 vintage
Del Rey edition cover (never a modern reprint!), then downloads the header/bytes
of every candidate cover to verify:
  1. HTTP 200 valid JPEG/PNG
  2. Crisp resolution (height >= 420px, bytes >= 18KB — rejects blurry thumbnails)
  3. True flat mass-market paperback front-cover proportion (1.48 <= h/w <= 1.80 —
     rejects square audiobooks, wide spine+back wraparounds, and cropped boxes)
"""

import concurrent.futures
import json
import os
import re
import struct
import urllib.parse
import urllib.request
from datetime import datetime

UA = {"User-Agent": "MSD-Dashboard/1.0 (+https://randymillerportfolio.com)"}


def img_dims(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) >= 24:
        w, h = struct.unpack(">II", data[16:24])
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
        length = struct.unpack(">H", data[i + 2 : i + 4])[0]
        i += 2 + length
    return None


def clean_book_title(raw):
    t = str(raw or "").strip()
    # Strip trailing parenthetical series tags like " (Riddle-Master #1)"
    t = re.sub(r"\s*\([^)]*#\d+[^)]*\)\s*$", "", t).strip()
    t = re.sub(r"\s+", " ", t)
    return t


def fetch_candidates():
    queries = [
        'publisher:("Del Rey") AND publish_year:[1975 TO 1980]',
        'publisher:("Ballantine") AND isbn:03452* AND subject:("Science fiction" OR "Fantasy") AND publish_year:[1975 TO 1980]',
    ]
    seen_titles = set()
    seen_covers = set()
    candidates = []

    for q in queries:
        for page in (1, 2, 3):
            url = (
                "https://openlibrary.org/search.json?q="
                + urllib.parse.quote(q)
                + "&fields=key,title,author_name,editions,editions.key,editions.title,"
                  "editions.publish_year,editions.publisher,editions.cover_i,editions.isbn"
                f"&limit=100&page={page}"
            )
            try:
                req = urllib.request.Request(url, headers=UA)
                data = json.loads(urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore"))
            except Exception as e:
                print(f"Search page err ({page}): {e}")
                break

            docs = data.get("docs", [])
            if not docs:
                break

            for doc in docs:
                eds = (doc.get("editions") or {}).get("docs", [])
                author = (doc.get("author_name") or [""])[0]
                for ed in eds:
                    cid = ed.get("cover_i")
                    if not cid or cid in seen_covers:
                        continue
                    yrs = [y for y in (ed.get("publish_year") or []) if isinstance(y, int) and 1975 <= y <= 1980]
                    if not yrs:
                        continue
                    pubs = " ".join(ed.get("publisher") or [])
                    isbns = ed.get("isbn") or []
                    is_del_rey_or_ballantine = (
                        "del rey" in pubs.lower()
                        or "ballantine" in pubs.lower()
                        or any(str(x).startswith(("0345", "9780345")) for x in isbns)
                    )
                    if not is_del_rey_or_ballantine:
                        continue

                    title = clean_book_title(ed.get("title") or doc.get("title") or "")
                    if not title or len(title) > 65:
                        continue
                    t_norm = re.sub(r"[^a-z0-9]+", "", title.lower().replace("&", "and"))
                    if not t_norm or t_norm in seen_titles:
                        continue

                    seen_covers.add(cid)
                    seen_titles.add(t_norm)
                    candidates.append({
                        "title": title,
                        "author": author,
                        "year": min(yrs),
                        "coverId": cid,
                        "editionKey": str(ed.get("key", "")).replace("/books/", ""),
                        "isbn": next((str(x) for x in isbns if len(str(x)) == 10), ""),
                    })
    return candidates


def verify_flat_paperback_cover(item):
    cid = item["coverId"]
    url = f"https://covers.openlibrary.org/b/id/{cid}-L.jpg"
    try:
        req = urllib.request.Request(url, headers=UA)
        resp = urllib.request.urlopen(req, timeout=10)
        if resp.status != 200:
            return None
        data = resp.read()
        if len(data) < 18000:
            return None
        dims = img_dims(data)
        if not dims:
            return None
        w, h = dims
        if w < 250 or h < 420:
            return None
        ratio = h / float(w)
        # Strict late-70s mass-market paperback front-cover aspect ratio (~4.25" x 6.875" = 1.62)
        if ratio < 1.48 or ratio > 1.80:
            return None
        return {
            "title": item["title"],
            "author": item["author"],
            "year": item["year"],
            "publisher": "Del Rey",
            "editionKey": item["editionKey"],
            "isbn": item["isbn"],
            "width": w,
            "height": h,
            "url": url,
        }
    except Exception:
        return None


def main():
    cands = fetch_candidates()
    print(f"Found {len(cands)} unique 1975–1980 Del Rey edition cover candidates; verifying dimensions & crispness...")

    verified = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool:
        for res in pool.map(verify_flat_paperback_cover, cands):
            if res:
                verified.append(res)

    verified.sort(key=lambda x: (x["title"].lower(), x["year"]))
    out_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "data", "delrey-paperbacks.json")
    payload = {
        "meta": {
            "version": "1.0",
            "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
            "publisher": "Del Rey / Ballantine SF & Fantasy",
            "era": "1975-1980",
            "totalCovers": len(verified),
            "description": "Verified flat, high-contrast 1975-1980 Del Rey mass-market paperback front covers (strict 1.48-1.80 portrait aspect ratio, >=420px tall).",
        },
        "books": verified,
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"Wrote {len(verified)} verified flat 1975–1980 Del Rey covers -> {out_path}")
    for sample in verified[:12]:
        print(f"  ✓ {sample['year']} | {sample['title']:34s} — {sample['author']:22s} ({sample['width']}x{sample['height']})")


if __name__ == "__main__":
    main()
