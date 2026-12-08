#!/usr/bin/env python3
"""Download tile icons from the OSRS Wiki, once.

Run this after adding tiles to data/tiles.json. It only downloads icons that
are not already in icons/, one at a time with a pause between requests, so we
don't put load on the Wiki. The website itself never contacts the Wiki.

Usage: python3 scripts/fetch-icons.py [--tiles data/tiles.json] [--out icons] [--dry-run]
"""
import argparse
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

USER_AGENT = "osrs-bingo-board-maker/1.0 (icon fetch; run by a maintainer)"
BASE = "https://oldschool.runescape.wiki/images/"
PAUSE_SECONDS = 1.0


def missing_files(tiles, out_dir):
    """Unique wikiFiles not yet in out_dir, in first-seen order."""
    seen, missing = set(), []
    for tile in tiles:
        for name in tile.get("wikiFiles", []):
            if name in seen:
                continue
            seen.add(name)
            if not (Path(out_dir) / name).exists():
                missing.append(name)
    return missing


def wiki_url(filename):
    return BASE + urllib.parse.quote(filename.replace(" ", "_"))


def fetch_all(names, out_dir, opener=urllib.request.urlopen, sleep=time.sleep):
    """Download each file. Returns (fetched, failed)."""
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    fetched, failed = [], []
    for i, name in enumerate(names):
        if i:
            sleep(PAUSE_SECONDS)
        req = urllib.request.Request(wiki_url(name), headers={"User-Agent": USER_AGENT})
        try:
            with opener(req, timeout=30) as res:
                data = res.read()
        except Exception as err:  # noqa: BLE001 - report and carry on
            print(f"  failed  {name}: {err}")
            failed.append(name)
            continue
        tmp = out_dir / (name + ".part")
        tmp.write_bytes(data)
        tmp.replace(out_dir / name)
        print(f"  fetched {name}")
        fetched.append(name)
    return fetched, failed


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--tiles", default="data/tiles.json")
    parser.add_argument("--out", default="icons")
    parser.add_argument("--dry-run", action="store_true", help="list what would be downloaded")
    args = parser.parse_args(argv)

    tiles = json.loads(Path(args.tiles).read_text(encoding="utf-8"))
    names = missing_files(tiles, args.out)
    if not names:
        print("All icons are already downloaded.")
        return 0
    print(f"{len(names)} icon(s) to download:")
    if args.dry_run:
        for n in names:
            print(f"  {n}")
        return 0
    fetched, failed = fetch_all(names, args.out)
    print(f"Done: {len(fetched)} fetched, {len(failed)} failed.")
    if failed:
        print("Check the wikiFiles names of the failed ones on the Wiki.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
