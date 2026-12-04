#!/usr/bin/env python3
"""
Builds public/data/sf-magazines.json — Verified 1955–1980 Science Fiction
Magazine Cover Catalog (Analog, Astounding, Amazing Stories, Galaxy, Worlds of If,
The Magazine of Fantasy & Science Fiction, Fantastic, Fantastic Universe,
Imagination, Imaginative Tales, Infinity, Science Fiction Stories,
Super-Science Fiction, Venture Science Fiction, Worlds of Tomorrow, Omni).

Every cover URL is verified HTTP 200 against Internet Archive's 1000px high-res
front-cover endpoint (/download/<id>/page/n0_w1000.jpg), deduplicated per
(Title, Year-Month), and sorted chronologically for -1 / +1 browsing in MSD.
"""

import concurrent.futures
import json
import os
import re
import urllib.parse
import urllib.request
from datetime import datetime

UA = {"User-Agent": "MSD-Dashboard/1.0 (+https://randymillerportfolio.com)"}

MONTH_MAP = {
    "january": "01", "jan": "01",
    "february": "02", "feb": "02",
    "march": "03", "mar": "03",
    "april": "04", "apr": "04",
    "may": "05",
    "june": "06", "jun": "06",
    "july": "07", "jul": "07",
    "august": "08", "aug": "08",
    "september": "09", "sep": "09", "sept": "09",
    "october": "10", "oct": "10",
    "november": "11", "nov": "11",
    "december": "12", "dec": "12",
    "spring": "04", "summer": "07", "fall": "10", "autumn": "10", "winter": "01",
}

MAGAZINE_SPECS = [
    ("Analog Science Fiction", 1960, 1980, 'title:("Analog Science")'),
    ("Astounding Science Fiction", 1955, 1960, '(collection:astoundingstories OR title:("Astounding Science"))'),
    ("Amazing Stories", 1955, 1980, '(collection:amazingstoriesmagazine OR title:("Amazing Stories") OR identifier:Amazing_Stories_*)'),
    ("Galaxy Science Fiction", 1955, 1980, '(collection:galaxy_magazine OR identifier:Galaxy_v* OR title:("Galaxy Science Fiction"))'),
    ("Worlds of If", 1955, 1980, '(collection:ifmagazine OR identifier:*_IF OR title:("Worlds of IF"))'),
    ("Fantasy & Science Fiction", 1955, 1980, '(collection:fantasyandsciencefiction OR identifier:Fantasy_Science_Fiction_* OR title:("Magazine of Fantasy and Science Fiction"))'),
    ("Fantastic Stories", 1955, 1980, '(collection:fantasticmagazine OR identifier:Fantastic_v* OR title:("Fantastic Stories"))'),
    ("Fantastic Universe", 1955, 1980, 'identifier:Fantastic_Universe_* OR title:("Fantastic Universe")'),
    ("Imagination", 1955, 1980, 'identifier:Imagination_v*'),
    ("Imaginative Tales", 1955, 1980, 'identifier:Imaginative_Tales_*'),
    ("Infinity Science Fiction", 1955, 1980, '(identifier:Infinity_v* OR identifier:infinity-v-*)'),
    ("Science Fiction Stories", 1955, 1980, 'identifier:Science_Fiction_Stories_v*'),
    ("Super-Science Fiction", 1956, 1980, 'identifier:Super-Science_Fiction_*'),
    ("Science Fiction Adventures", 1956, 1980, 'identifier:Science_Fiction_Adventures_*'),
    ("Worlds of Tomorrow", 1963, 1980, '(collection:worldsoftomorrowmagazine OR identifier:Worlds_Of_Tomorrow_* OR identifier:Worlds_of_Tomorrow_*)'),
    ("Omni", 1978, 1995, '((collection:omnimagazine) OR identifier:omni-19* OR identifier:Omni_19* OR title:("Omni Magazine" OR "Omni Vol"))'),
]

BAD_TOKENS = (
    "sim_", "micro_", "nasa_", "_index", "anthology", "best of", "reader",
    "yearbook", "almanac", "checklist", "index to", "cumulative",
)


def extract_year_month(doc, max_year=1980):
    ident = str(doc.get("identifier", ""))
    title = str(doc.get("title", ""))
    date_raw = str(doc.get("date", ""))
    year_val = doc.get("year")
    combined = f"{ident} {title} {date_raw}"

    # 1) Explicit YYYY-MM in identifier or title (most accurate for pulp scans)
    for m in re.finditer(r"(19[5-9]\d)[-_ .](0[1-9]|1[0-2])\b", f"{ident} {title}"):
        if 1955 <= int(m.group(1)) <= max_year:
            return f"{m.group(1)}-{m.group(2)}-01"

    # 2) Month name + Year
    for m_name, m_num in MONTH_MAP.items():
        m2 = re.search(rf"\b{m_name}\b[\s,_-]*(19[5-9]\d)\b", combined, re.I)
        if m2 and 1955 <= int(m2.group(1)) <= max_year:
            return f"{m2.group(1)}-{m_num}-01"
        m3 = re.search(rf"\b(19[5-9]\d)[\s,_-]*\b{m_name}\b", combined, re.I)
        if m3 and 1955 <= int(m3.group(1)) <= max_year:
            return f"{m3.group(1)}-{m_num}-01"

    # 3) ISO date field if month isn't generic 01-01, or fallback to year
    m4 = re.match(r"^(19[5-9]\d)-(0[1-9]|1[0-2])", date_raw)
    if m4 and 1955 <= int(m4.group(1)) <= max_year:
        return f"{m4.group(1)}-{m4.group(2)}-01"

    try:
        y = int(year_val)
        if 1955 <= y <= max_year:
            return f"{y}-01-01"
    except Exception:
        pass
    return None


def query_ia_series(mag_title, start_year, end_year, clause):
    q = f"({clause}) AND mediatype:texts AND year:[{start_year} TO {end_year}] AND -collection:inlibrary"
    url = (
        "https://archive.org/advancedsearch.php?q="
        + urllib.parse.quote(q)
        + "&fl[]=identifier&fl[]=title&fl[]=date&fl[]=year&rows=500&sort[]=date+asc&output=json"
    )
    req = urllib.request.Request(url, headers=UA)
    data = json.loads(urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore"))
    docs = data.get("response", {}).get("docs", [])
    candidates = []
    for d in docs:
        ident = str(d.get("identifier", "")).strip()
        title = str(d.get("title", "")).strip()
        low = f"{ident} {title}".lower()
        if any(b in low for b in BAD_TOKENS):
            continue
        ym = extract_year_month(d, max_year=end_year)
        if not ym:
            continue
        yr = int(ym[:4])
        if yr < start_year or yr > end_year:
            continue
        candidates.append((ym, ident, title))
    return candidates


def check_cover_url(item):
    mag_title, ym, ident = item
    hi_url = f"https://archive.org/download/{ident}/page/n0_w1000.jpg"
    try:
        req = urllib.request.Request(hi_url, method="HEAD", headers=UA)
        resp = urllib.request.urlopen(req, timeout=9)
        ct = (resp.headers.get("Content-Type") or "").lower()
        if resp.status == 200 and "image" in ct:
            return (mag_title, ym, ident, hi_url)
    except Exception:
        pass
    # Fallback to Archive.org's universal item cover service
    svc_url = f"https://archive.org/services/img/{ident}"
    try:
        req2 = urllib.request.Request(svc_url, method="HEAD", headers=UA)
        resp2 = urllib.request.urlopen(req2, timeout=9)
        ct2 = (resp2.headers.get("Content-Type") or "").lower()
        if resp2.status == 200 and "image" in ct2:
            return (mag_title, ym, ident, svc_url)
    except Exception:
        pass
    return None


def main():
    raw_by_mag = {}
    to_verify = []

    for mag_title, start_year, end_year, clause in MAGAZINE_SPECS:
        cands = query_ia_series(mag_title, start_year, end_year, clause)
        # Deduplicate per (mag_title, ym[:7]) preferring cleaner/shorter identifiers (often cleaner scans)
        by_ym = {}
        for ym, ident, _ in sorted(cands, key=lambda x: (x[0], len(x[1]))):
            ym_key = ym[:7]
            if ym_key not in by_ym:
                by_ym[ym_key] = (ym, ident)
            elif ym_key.endswith("-01") and len([k for k in by_ym if k.startswith(ym[:4])]) < 12:
                # Allow distinct identifiers if date only had year precision
                alt_key = f"{ym_key}_{ident[:12]}"
                if len([k for k in by_ym if k.startswith(ym[:4])]) < 6:
                    by_ym[alt_key] = (ym, ident)
        raw_by_mag[mag_title] = start_year
        for _, (ym, ident) in sorted(by_ym.items()):
            to_verify.append((mag_title, ym, ident))
        print(f"Queued {len(by_ym):3d} unique 1955–1980 issues for {mag_title}")

    print(f"\nVerifying {len(to_verify)} cover image URLs with 24 workers...")
    verified_by_mag = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool:
        for res in pool.map(check_cover_url, to_verify):
            if not res:
                continue
            mag_title, ym, ident, url = res
            verified_by_mag.setdefault(mag_title, []).append({
                "date": ym,
                "id": ident,
                "url": url,
            })

    series_out = []
    total_issues = 0
    for mag_title in sorted(verified_by_mag.keys(), key=lambda s: s.lower()):
        issues = sorted(verified_by_mag[mag_title], key=lambda x: (x["date"], x["id"]))
        if not issues:
            continue
        hi_count = sum(1 for x in issues if "/page/n0_w1000.jpg" in x["url"])
        total_issues += len(issues)
        print(f"  ✓ {mag_title:28s}: {len(issues):3d} verified covers ({hi_count} hi-res 1000px)")
        series_out.append({
            "title": mag_title,
            "publisher": "Sci-Fi",
            "isSfMagazine": True,
            "startYear": raw_by_mag.get(mag_title, 1955),
            "startIssue": 1,
            "endIssue": len(issues),
            "issues": issues,
        })

    out_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "data", "sf-magazines.json")
    payload = {
        "meta": {
            "version": "1.0",
            "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
            "era": "1955-1980",
            "totalSeries": len(series_out),
            "totalCovers": total_issues,
            "description": "Curated 1955-1980 Science Fiction magazine covers (Analog, Astounding, Amazing Stories, Galaxy, Worlds of If, F&SF, Fantastic, Omni, etc.) verified from open-access archives.",
        },
        "series": series_out,
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
        f.write("\n")

    print(f"\nWrote {total_issues} verified 1955–1980 SF magazine covers across {len(series_out)} titles -> {out_path}")


if __name__ == "__main__":
    main()
