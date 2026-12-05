#!/usr/bin/env python3
"""
Adds complete Heavy Metal Magazine (1977–present), Heavy Metal Special, and
Métal Hurlant (1975–1987) verified covers to public/data/sf-magazines.json,
and adds Heavy Metal-adjacent illustrated SF/fantasy comic anthologies
(Alien Worlds, Twisted Tales, Echo of Futurepast, Star*Reach, Imagine,
Cheval Noir, witzend) to public/data/comic-covers.json.
"""

import json
import os
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime

UA = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
}
CV_KEY = "1c6a9aa256310b85860d0c46f8897e4811983908"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def is_placeholder(url):
    if not url:
        return True
    low = url.lower()
    return any(
        bad in low
        for bad in (
            "question_mark",
            "image_not_available",
            "no_image",
            "no-image",
            "default_image",
            "/blank.",
            "/blank_",
            "/blank-",
        )
    )


def fetch_cv_volume_issues(vol_id, display_title, add_issue_tag=False):
    issues_out = []
    offset = 0
    total = None
    while total is None or offset < total:
        url = (
            f"https://comicvine.gamespot.com/api/issues/?api_key={CV_KEY}"
            f"&format=json&filter=volume:{vol_id}&limit=100&offset={offset}"
            f"&sort=cover_date:asc&field_list=id,issue_number,name,cover_date,image"
        )
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=20) as r:
            data = json.loads(r.read().decode("utf-8", "ignore"))
        if total is None:
            total = int(data.get("number_of_total_results") or 0)
        batch = data.get("results") or []
        if not batch:
            break
        for it in batch:
            img = it.get("image") or {}
            img_url = img.get("original_url") or img.get("super_url") or img.get("medium_url") or ""
            if not img_url or is_placeholder(img_url):
                continue
            raw_num = str(it.get("issue_number") or "").strip()
            cdate = str(it.get("cover_date") or "").strip()
            # Infer YYYY-MM-01 from 6-digit issue_number like '197704' if cover_date is missing
            if not cdate and re.match(r"^(19|20)\d{2}(0[1-9]|1[0-2])$", raw_num):
                cdate = f"{raw_num[:4]}-{raw_num[4:6]}-01"
            entry = {
                "date": cdate or "",
                "id": f"cv_{vol_id}_{it.get('id')}",
                "url": img_url,
            }
            if add_issue_tag and raw_num and not re.match(r"^(19|20)\d{4}$", raw_num):
                entry["issueTag"] = f"#{raw_num}"
            elif not add_issue_tag and raw_num and len(raw_num) <= 4 and raw_num.isdigit():
                entry["issueTag"] = f"#{raw_num}"
            issues_out.append((cdate or "9999-99-99", raw_num, entry))
        offset += len(batch)
        time.sleep(0.35)

    # Deduplicate by image URL while preserving chronological order
    seen_urls = set()
    clean = []
    for _, _, entry in sorted(issues_out, key=lambda x: (x[0], x[1])):
        if entry["url"] in seen_urls:
            continue
        seen_urls.add(entry["url"])
        clean.append(entry)
    print(f"  ✓ {display_title} (vol {vol_id}): {len(clean)} verified covers")
    return clean


def main():
    sf_path = os.path.join(ROOT, "public", "data", "sf-magazines.json")
    cc_path = os.path.join(ROOT, "public", "data", "comic-covers.json")

    sf_data = json.load(open(sf_path, encoding="utf-8"))
    existing_sf = [
        s
        for s in sf_data.get("series", [])
        if s.get("title") not in ("Heavy Metal", "Heavy Metal Special", "Métal Hurlant")
    ]

    hm_issues = fetch_cv_volume_issues(19498, "Heavy Metal", add_issue_tag=False)
    hms_issues = fetch_cv_volume_issues(35025, "Heavy Metal Special", add_issue_tag=True)
    mh_issues = fetch_cv_volume_issues(30007, "Métal Hurlant", add_issue_tag=True)

    new_mag_series = [
        {
            "title": "Heavy Metal",
            "publisher": "Heavy Metal",
            "isSfMagazine": True,
            "startYear": 1977,
            "startIssue": 1,
            "endIssue": len(hm_issues),
            "issues": hm_issues,
        },
        {
            "title": "Heavy Metal Special",
            "publisher": "Heavy Metal",
            "isSfMagazine": True,
            "startYear": 1989,
            "startIssue": 1,
            "endIssue": len(hms_issues),
            "issues": hms_issues,
        },
        {
            "title": "Métal Hurlant",
            "publisher": "Humanoids",
            "isSfMagazine": True,
            "startYear": 1975,
            "startIssue": 1,
            "endIssue": len(mh_issues),
            "issues": mh_issues,
        },
    ]

    merged_sf = sorted(
        existing_sf + [s for s in new_mag_series if len(s["issues"]) > 0],
        key=lambda x: x["title"].lower(),
    )
    total_sf_covers = sum(len(s.get("issues") or []) for s in merged_sf)
    sf_data["series"] = merged_sf
    sf_data["meta"].update(
        {
            "lastUpdated": datetime.now().strftime("%Y-%m-%d %I:%M %p"),
            "era": "1955-1980 SF Magazines + Complete Omni, Heavy Metal & Métal Hurlant",
            "totalSeries": len(merged_sf),
            "totalCovers": total_sf_covers,
        }
    )
    with open(sf_path, "w", encoding="utf-8") as f:
        json.dump(sf_data, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"Updated {sf_path}: {len(merged_sf)} series, {total_sf_covers} total magazine covers")

    # Add Heavy Metal-adjacent illustrated SF/fantasy anthologies to comic-covers.json
    adjacent_to_add = [
        {"title": "Alien Worlds", "publisher": "Pacific", "startYear": 1982, "startIssue": 1, "endIssue": 9},
        {"title": "Cheval Noir", "publisher": "Dark Horse", "startYear": 1989, "startIssue": 1, "endIssue": 50},
        {"title": "Echo of Futurepast", "publisher": "Continuity", "startYear": 1984, "startIssue": 1, "endIssue": 9},
        {"title": "Imagine", "publisher": "Star Reach", "startYear": 1977, "startIssue": 1, "endIssue": 6},
        {"title": "Star*Reach", "publisher": "Star Reach", "startYear": 1974, "startIssue": 1, "endIssue": 18},
        {"title": "Twisted Tales", "publisher": "Pacific", "startYear": 1982, "startIssue": 1, "endIssue": 10},
        {"title": "witzend", "publisher": "Wallace Wood", "startYear": 1966, "startIssue": 1, "endIssue": 13},
    ]

    cc_data = json.load(open(cc_path, encoding="utf-8"))
    combined = list(cc_data.get("series") or []) + adjacent_to_add
    seen_sigs = set()
    unique_cc = []
    for s in combined:
        sig = (
            str(s.get("title", "")).strip().lower(),
            int(s.get("startYear") or 0),
            int(s.get("startIssue") or 1),
            int(s.get("endIssue") or 1),
        )
        if sig in seen_sigs:
            continue
        seen_sigs.add(sig)
        unique_cc.append(s)

    unique_cc.sort(key=lambda s: str(s.get("title", "")).strip().lower())
    cc_data["series"] = unique_cc
    cc_data["meta"]["lastUpdated"] = datetime.now().strftime("%Y-%m-%d %I:%M %p CST")
    with open(cc_path, "w", encoding="utf-8") as f:
        json.dump(cc_data, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"Updated {cc_path}: {len(unique_cc)} unique comic & anthology series")


if __name__ == "__main__":
    main()
