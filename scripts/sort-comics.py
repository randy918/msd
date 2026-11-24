#!/usr/bin/env python3
"""
Casual alphabetical maintenance helper for public/data/comic-covers.json.
Sorts `series` A-Z by title, updates `meta.lastUpdated`, and writes clean JSON.

Usage:
  python3 scripts/sort-comics.py
"""

import json
import os
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, "public", "data", "comic-covers.json")


def sort_key(entry: dict) -> str:
    return str(entry.get("title", "")).strip().lower()


def main() -> None:
    with open(JSON_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    series = data.get("series", [])
    series.sort(key=sort_key)
    data["series"] = series

    meta = data.setdefault("meta", {})
    meta["lastUpdated"] = datetime.now().strftime("%Y-%m-%d %I:%M %p").lower().replace(" am", " am CST").replace(" pm", " pm CST")
    meta["sortedBy"] = "title"

    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"Sorted {len(series)} comic series alphabetically in {JSON_PATH}")


if __name__ == "__main__":
    main()
