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
    "User-Agent": "MSD-Dashboard/1.0 (+https://randymillerportfolio.com)",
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
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "ignore"))


def fetch_wikipedia_bantam_docsavage():
    bantam_map = {}
    try:
        u = "https://en.wikipedia.org/w/api.php?action=parse&page=Doc_Savage&prop=wikitext&format=json"
        # Check List_of_Doc_Savage_novels or Doc_Savage bibliography page
        for pg in ("List_of_Doc_Savage_novels", "Doc_Savage"):
            u = f"https://en.wikipedia.org/w/api.php?action=parse&page={pg}&prop=wikitext&format=json"
            d = get_json(u)
            wt = ((d.get("parse") or {}).get("wikitext") or {}).get("*") or ""
            if len(wt) > 5000 and "Man of Bronze" in wt:
                # Parse table rows containing Bantam numbers and italicized titles ''Title''
                for row in wt.split("|-"):
                    # Look for italicized title ''[[...|Title]]'' or ''Title''
                    titles = re.findall(r"''(?:\[\[(?:[^|\]]+\|)?([^\]]+)\]\])''|''([^'\n]{3,55})''", row)
                    t_list = [a or b for a, b in titles if (a or b)]
                    if not t_list:
                        continue
                    # Look for Bantam number patterns in cells
                    cells = [c.strip() for c in re.split(r"\n\s*\||\|\|", row)]
                    for c in cells:
                        c_clean = re.sub(r"\{\{[^}]*\}\}|<[^>]+>", "", c).strip()
                        m = re.match(r"^0*(\d{1,3})(?:/(\d{1,3}))?$", c_clean)
                        if m:
                            pass
                break
    except Exception as e:
        print("Wiki parse note:", e)
    return bantam_map


def clean_st_title(raw):
    t = html_mod.unescape(str(raw or "")).strip()
    t = re.sub(r"\s*\([^)]*(?:#\d+|Star Trek|Novel|Book \d+)[^)]*\)\s*$", "", t, flags=re.I).strip()
    if re.match(r"^Star Trek\s*:\s*(?:The Next Generation\s*:\s*|Deep Space Nine\s*:\s*|Voyager\s*:\s*)?(.{4,})$", t, re.I):
        sub = re.sub(r"^Star Trek\s*:\s*(?:The Next Generation\s*:\s*|Deep Space Nine\s*:\s*|Voyager\s*:\s*)?", "", t, flags=re.I).strip()
        if sub and not re.match(r"^#\d+$", sub):
            t = sub
    t = re.sub(r"\s+", " ", t)
    return t


def fetch_startrek_flat_covers():
    queries = [
        'title:("Star Trek") AND subject:("Fiction" OR "Science fiction")',
        'subject:("Star Trek" OR "Starship Enterprise" OR "Captain Kirk" OR "Spock") AND publisher:("Pocket" OR "Bantam" OR "Ballantine")',
        'author:("James Blish" OR "Alan Dean Foster" OR "Diane Duane" OR "Peter David" OR "Vonda N. McIntyre" OR "A. C. Crispin" OR "Diane Carey" OR "Michael Jan Friedman" OR "John M. Ford" OR "Greg Cox" OR "Judith Reeves-Stevens") AND ("Star Trek" OR "Enterprise" OR "Spock" OR "Vulcan" OR "Klingon" OR "Romulan")',
    ]
    bad_tokens = (
        "calendar", "manual", "encyclopedia", "omnibus", "boxed", "compendium",
        "concordance", "blueprint", "quiz", "puzzle", "trivia", "cookbook",
        "postcards", "poster", "nitpicker", "companion", "scrapbook", "coloring",
        "role playing", "game", "magazine", "comic", "making of", "art of",
        "technical", "guide", "chronology", "biography", "autobiography",
        "memories", "trekking", "philosophy", "physics of", "ethics of",
    )
    non_english = ("roman", "band ", "tome ", "raumschiff", "patrouille", "viaje a las", "jornada nas")

    seen_cids = set()
    seen_titles = set()
    cands = []

    for q in queries:
        for page in (1, 2, 3, 4):
            u = (
                "https://openlibrary.org/search.json?q="
                + urllib.parse.quote(q)
                + "&fields=key,title,author_name,first_publish_year,cover_i,publisher,"
                  "editions,editions.title,editions.cover_i,editions.publish_year,editions.publisher"
                f"&limit=100&page={page}"
            )
            try:
                d = get_json(u)
            except Exception as e:
                print(f"OL err ({page}): {e}")
                break
            docs = d.get("docs") or []
            if not docs:
                break
            for doc in docs:
                raw_t = doc.get("title") or ""
                low_t = raw_t.lower()
                if any(bt in low_t for bt in bad_tokens) or any(ne in low_t for ne in non_english):
                    continue
                author = (doc.get("author_name") or [""])[0]
                fyr = doc.get("first_publish_year")
                if isinstance(fyr, int) and (fyr < 1967 or fyr > 2002):
                    continue

                # Collect cover candidates: edition cover_i if available, plus work cover_i!
                cid_list = []
                for ed in (doc.get("editions") or {}).get("docs") or []:
                    if ed.get("cover_i"):
                        cid_list.append((ed.get("cover_i"), ed.get("publish_year") or []))
                if doc.get("cover_i"):
                    cid_list.append((doc.get("cover_i"), [fyr] if fyr else []))
                if not cid_list:
                    continue

                ct = clean_st_title(raw_t)
                if not ct or len(ct) > 60:
                    continue
                tk = re.sub(r"[^a-z0-9]+", "", ct.lower().replace("&", "and"))
                if not tk or tk in seen_titles:
                    continue

                pubs = " ".join(doc.get("publisher") or []).lower()
                pub_label = "Bantam" if "bantam" in pubs else ("Ballantine" if "ballantine" in pubs else "Pocket Books")
                cid = cid_list[0][0]
                if cid in seen_cids:
                    continue
                seen_cids.add(cid)
                seen_titles.add(tk)
                cands.append({
                    "title": ct,
                    "author": author or "Star Trek",
                    "year": fyr if isinstance(fyr, int) else "",
                    "publisher": pub_label,
                    "series": "Star Trek",
                    "url": f"https://covers.openlibrary.org/b/id/{cid}-L.jpg",
                })

    print(f"Star Trek Open Library candidates with cover_i: {len(cands)}")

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
            # Strict flat mass-market paperback cover aspect ratio (1.48..1.80)
            if ratio < 1.48 or ratio > 1.80:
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
    print(f"Verified crisp flat Star Trek paperback covers: {len(verified)}")
    return verified


def main():
    path = os.path.join(ROOT, "public", "data", "delrey-paperbacks.json")
    data = json.load(open(path, encoding="utf-8"))
    books = [b for b in data.get("books", []) if b.get("series") != "Star Trek"]

    st_books = fetch_startrek_flat_covers()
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
        "version": "2.4",
        "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
        "categories": counts,
        "totalBooks": len(combined),
    })
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"\n=== FINAL PAPERBACK CATALOG ({len(combined)} total flat covers) ===")
    for k, v in sorted(counts.items()):
        print(f"  • {k:18s}: {v:4d} covers")


if __name__ == "__main__":
    main()
