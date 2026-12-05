#!/usr/bin/env python3
"""
Adds verified flat Star Trek paperback covers (Bantam 1967-1981, Ballantine Star Trek Logs,
and Pocket Books Star Trek mass-market paperbacks) from Open Library, and attaches
official Bantam Doc Savage book titles from docsavage.org's Bantam checklist!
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

JSON_UA = {
    "User-Agent": "MSD-Dashboard/1.0 (+https://randymillerportfolio.com)",
    "Accept": "application/json",
}
IMG_UA = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def img_dims(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) >= 24:
        return struct.unpack(">II", data[16:24])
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


def get_json(url, timeout=25):
    req = urllib.request.Request(url, headers=JSON_UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "ignore"))


def clean_st_title(raw):
    t = html_mod.unescape(str(raw or "")).strip()
    t = re.sub(r"\s*\([^)]*(?:#\d+|Star Trek|Novel|Book \d+)[^)]*\)\s*$", "", t, flags=re.I).strip()
    # Keep "Star Trek 1" .. "Star Trek 12" & "Star Trek Log One" intact; strip redundant "Star Trek: " prefix on subtitled novels
    if re.match(r"^Star Trek\s*:\s*(?:The Next Generation\s*:\s*|Deep Space Nine\s*:\s*|Voyager\s*:\s*)?(.{4,})$", t, re.I):
        sub = re.sub(r"^Star Trek\s*:\s*(?:The Next Generation\s*:\s*|Deep Space Nine\s*:\s*|Voyager\s*:\s*)?", "", t, flags=re.I).strip()
        if sub and not re.match(r"^#\d+$", sub):
            t = sub
    t = re.sub(r"\s+", " ", t)
    return t


def fetch_docsavage_checklist_titles():
    num_to_title = {}
    try:
        pages = get_json("https://docsavage.org/wp-json/wp/v2/pages?search=bantam&per_page=20&_fields=id,slug,title,content")
        for p in pages:
            html = (p.get("content") or {}).get("rendered") or ""
            plain = html_mod.unescape(re.sub(r"<[^>]+>", "\n", html))
            for line in plain.splitlines():
                line = line.strip()
                # Match e.g. "1. The Man of Bronze" or "001 The Man of Bronze" or "#67 The Freckled Shark" or "97/98. Satan Black / Cargo Unknown"
                m = re.match(r"^#?0*(\d{1,3})(?:/\d{1,3})?[\s.:–—-]+([A-Z][A-Za-z0-9'\",/& -]{2,60})$", line)
                if m:
                    n = int(m.group(1))
                    ttl = m.group(2).strip()
                    if 1 <= n <= 126 and n not in num_to_title:
                        num_to_title[n] = ttl
    except Exception as e:
        print("docsavage wp pages err:", e)

    # Also query Open Library "Kenneth Robeson" Doc Savage works for "#N" -> title mapping
    try:
        for page in (1, 2):
            u = (
                "https://openlibrary.org/search.json?q="
                + urllib.parse.quote('author:("Kenneth Robeson") "Doc Savage"')
                + f"&fields=title,editions,editions.title&limit=100&page={page}"
            )
            d = get_json(u)
            for doc in d.get("docs") or []:
                all_t = [doc.get("title") or ""] + [
                    e.get("title") or "" for e in ((doc.get("editions") or {}).get("docs") or [])
                ]
                for rt in all_t:
                    m = re.search(r"Doc Savage\.?\s*#\s*0*(\d{1,3})\b[\s.:–—-]+([A-Za-z0-9'\",/& -]{3,55})", rt, re.I)
                    if m:
                        n = int(m.group(1))
                        ttl = m.group(2).strip(" .,-")
                        if 1 <= n <= 126 and n not in num_to_title and "doc savage" not in ttl.lower():
                            num_to_title[n] = ttl
    except Exception as e:
        print("OL doc savage title err:", e)

    print(f"Resolved {len(num_to_title)} specific Bantam Doc Savage novel titles")
    return num_to_title


def fetch_startrek_openlibrary():
    queries = [
        'title:("Star Trek") AND publisher:("Bantam" OR "Ballantine" OR "Pocket")',
        '"Star Trek" AND isbn:(0671* OR 0553* OR 0345* OR 07434*)',
        'author:("James Blish" OR "Alan Dean Foster" OR "Diane Duane" OR "Peter David" OR "Vonda N. McIntyre" OR "A. C. Crispin" OR "Diane Carey" OR "Michael Jan Friedman" OR "Judith Reeves-Stevens" OR "John M. Ford" OR "Greg Bear" OR "David Gerrold" OR "Sondra Marshak") AND "Star Trek"',
    ]
    bad_tokens = (
        "calendar", "manual", "encyclopedia", "omnibus", "boxed", "compendium",
        "concordance", "blueprint", "quiz", "puzzle", "trivia", "cookbook",
        "postcards", "poster", "nitpicker", "companion", "scrapbook", "coloring",
        "role playing", "game", "magazine", "comic", "making of", "art of",
    )
    seen_cids = set()
    seen_titles = set()
    cands = []

    for q in queries:
        for page in (1, 2, 3, 4):
            u = (
                "https://openlibrary.org/search.json?q="
                + urllib.parse.quote(q)
                + "&fields=title,author_name,first_publish_year,editions,editions.title,"
                  "editions.publish_year,editions.publisher,editions.cover_i,editions.isbn"
                f"&limit=100&page={page}"
            )
            try:
                d = get_json(u)
            except Exception as e:
                print(f"OL query err ({q[:28]} p{page}): {e}")
                break
            docs = d.get("docs") or []
            if not docs:
                break
            for doc in docs:
                author = (doc.get("author_name") or [""])[0]
                fyr = doc.get("first_publish_year")
                doc_cids = []
                for ed in (doc.get("editions") or {}).get("docs") or []:
                    cid = ed.get("cover_i")
                    if not cid:
                        continue
                    pubs = " ".join(ed.get("publisher") or []).lower()
                    isbns = [str(x) for x in (ed.get("isbn") or [])]
                    is_st_pb = (
                        any(p in pubs for p in ("bantam", "ballantine", "pocket", "del rey", "titan", "corgi"))
                        or any(x.startswith(("0671", "9780671", "0553", "9780553", "0345", "07434")) for x in isbns)
                    )
                    if not is_st_pb:
                        continue
                    yrs = [y for y in (ed.get("publish_year") or []) if isinstance(y, int) and 1967 <= y <= 2000]
                    yr = min(yrs) if yrs else (fyr if isinstance(fyr, int) and 1967 <= fyr <= 2000 else "")
                    pub_label = (
                        "Bantam" if ("bantam" in pubs or any(x.startswith("0553") for x in isbns))
                        else ("Ballantine" if ("ballantine" in pubs or any(x.startswith("0345") for x in isbns)) else "Pocket Books")
                    )
                    doc_cids.append((0 if yr and yr <= 1990 else 1, cid, ed.get("title") or doc.get("title") or "", yr, pub_label))

                doc_cids.sort(key=lambda x: x[0])
                for _, cid, raw_t, yr, pub_label in doc_cids:
                    if cid in seen_cids:
                        continue
                    if any(bt in raw_t.lower() for bt in bad_tokens):
                        continue
                    ct = clean_st_title(raw_t)
                    if not ct or len(ct) > 62:
                        continue
                    tk = re.sub(r"[^a-z0-9]+", "", ct.lower().replace("&", "and"))
                    if not tk or tk in seen_titles:
                        continue
                    seen_cids.add(cid)
                    seen_titles.add(tk)
                    cands.append({
                        "title": ct,
                        "author": author,
                        "year": yr or "",
                        "publisher": pub_label,
                        "series": "Star Trek",
                        "url": f"https://covers.openlibrary.org/b/id/{cid}-L.jpg",
                    })
                    break

    print(f"Open Library Star Trek paperback candidates: {len(cands)}")

    def verify_st(item):
        try:
            req = urllib.request.Request(item["url"], headers=IMG_UA)
            with urllib.request.urlopen(req, timeout=12) as r:
                if r.status != 200:
                    return None
                data = r.read()
            if len(data) < 15000:
                return None
            dims = img_dims(data)
            if not dims:
                return None
            w, h = dims
            if w < 230 or h < 380:
                return None
            ratio = h / float(w)
            if ratio < 1.46 or ratio > 1.82:
                return None
            item["width"], item["height"] = w, h
            return item
        except Exception:
            return None

    verified = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=28) as pool:
        for res in pool.map(verify_st, cands):
            if res:
                verified.append(res)
    print(f"Verified flat Open Library Star Trek covers: {len(verified)}")
    return verified


def main():
    path = os.path.join(ROOT, "public", "data", "delrey-paperbacks.json")
    data = json.load(open(path, encoding="utf-8"))
    books = [b for b in data.get("books", []) if b.get("series") != "Star Trek"]

    ds_titles = fetch_docsavage_checklist_titles()
    for b in books:
        if b.get("series") == "Doc Savage":
            n = b.get("seriesNum")
            if n in ds_titles:
                b["title"] = ds_titles[n]

    st_books = fetch_startrek_openlibrary()

    # Remove any Star Trek Log duplicates that were already in Del Rey so no book appears twice!
    st_urls = {b["url"] for b in st_books}
    existing_urls = {b["url"] for b in books}
    st_dedup = [b for b in st_books if b["url"] not in existing_urls]

    combined = books + st_dedup
    combined.sort(
        key=lambda x: (
            str(x.get("series") or x.get("publisher") or ""),
            int(x.get("seriesNum") or 9999),
            str(x.get("title") or "").lower(),
        )
    )

    counts = {}
    for b in combined:
        cat = b.get("series") or b.get("publisher") or "Other"
        counts[cat] = counts.get(cat, 0) + 1

    data["books"] = combined
    data["meta"].update({
        "version": "2.3",
        "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
        "categories": counts,
        "totalBooks": len(combined),
    })
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"\n=== FINAL VERIFIED PAPERBACK POOL ({len(combined)} covers) ===")
    for k, v in sorted(counts.items()):
        print(f"  • {k:18s}: {v:4d} flat covers")


if __name__ == "__main__":
    main()
