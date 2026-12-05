#!/usr/bin/env python3
"""
Casual alphabetical maintenance & deduplication helper for public/data/comic-covers.json.
Deduplicates identical series entries, sorts `series` A-Z by title, updates `meta.lastUpdated`,
and writes clean JSON.

Usage:
  python3 scripts/sort-comics.py
"""

import json
import os
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, "public", "data", "comic-covers.json")


def sort_key(entry: dict):
    return (
        str(entry.get("title", "")).strip().lower(),
        int(entry.get("startYear", 0) or 0),
        int(entry.get("startIssue", 1) or 1),
    )


def main() -> None:
    with open(JSON_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    raw_series = data.get("series", [])
    seen = set()
    deduped = []
    removed = 0
    for s in raw_series:
        sig = (
            str(s.get("title", "")).strip().lower(),
            int(s.get("startYear", 0) or 0),
            int(s.get("startIssue", 1) or 1),
            int(s.get("endIssue", 1) or 1),
            str(s.get("issuePrefix", "")).strip().lower(),
        )
        if sig in seen:
            removed += 1
            continue
        seen.add(sig)
        deduped.append(s)

    deduped.sort(key=sort_key)
    data["series"] = deduped

    meta = data.setdefault("meta", {})
    meta["lastUpdated"] = (
        datetime.now()
        .strftime("%Y-%m-%d %I:%M %p")
        .lower()
        .replace(" am", " am CST")
        .replace(" pm", " pm CST")
    )
    meta["sortedBy"] = "title"

    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(
        f"Sorted {len(deduped)} unique comic series alphabetically in {JSON_PATH} "
        f"(removed {removed} duplicates)"
    )


if __name__ == "__main__":
    main()
