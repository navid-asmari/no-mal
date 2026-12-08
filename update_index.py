#!/usr/bin/env python3
"""Rebuild artists/index.json from the folders under artists/.

Run this after adding, renaming or deleting songs or artists, then commit.

Folder layout:
    artists/<artist-id>/artist.json         name, language, lang, order
    artists/<artist-id>/songs/<id>_en.txt   English translation
    artists/<artist-id>/songs/<id>_<xx>.txt original lyrics (xx = de, fr, ...)

Text file format: first line = song title, then optionally "by <artist>",
then a blank line, then the lyrics.
"""
import json
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ARTISTS = ROOT / "artists"
OUTPUT = ARTISTS / "index.json"


def sort_key(text):
    # Sort "Bänk" next to "Bahnhof", not after "Z".
    folded = unicodedata.normalize("NFKD", text.casefold())
    return "".join(c for c in folded if not unicodedata.combining(c))


def first_line(path):
    with path.open(encoding="utf-8-sig") as f:
        return f.readline().strip()


def scan_artist(folder, warnings):
    meta_file = folder / "artist.json"
    meta = {}
    if meta_file.exists():
        meta = json.loads(meta_file.read_text(encoding="utf-8-sig"))

    songs = []
    song_dir = folder / "songs"
    if song_dir.is_dir():
        files = {}
        for f in song_dir.glob("*.txt"):
            if "_" not in f.stem:
                warnings.append(f"skipped (no _de/_en suffix): {f.relative_to(ROOT)}")
                continue
            song_id, lang = f.stem.rsplit("_", 1)
            files.setdefault(song_id, {})[lang] = f

        for song_id, langs in files.items():
            en = langs.pop("en", None)
            if en is None or not langs:
                warnings.append(f"skipped (missing pair): {folder.name}/songs/{song_id}_*.txt")
                continue
            if len(langs) > 1:
                warnings.append(f"several originals for {folder.name}/{song_id}: {sorted(langs)}")
            original = langs[sorted(langs)[0]]
            songs.append({
                "id": song_id,
                "title": first_line(original) or song_id,
                "original": original.name,
                "en": en.name,
            })

    songs.sort(key=lambda s: sort_key(s["title"]))
    return {
        "id": folder.name,
        "name": meta.get("name", folder.name),
        "language": meta.get("language", "Original"),
        "lang": meta.get("lang", ""),
        "order": meta.get("order", 999),
        "songs": songs,
    }


def main():
    if not ARTISTS.is_dir():
        sys.exit(f"Folder not found: {ARTISTS}")
    warnings = []
    artists = [scan_artist(d, warnings) for d in ARTISTS.iterdir()
               if d.is_dir() and not d.name.startswith(".")]
    artists.sort(key=lambda a: (a["order"], sort_key(a["name"])))
    for a in artists:
        del a["order"]

    OUTPUT.write_text(json.dumps(artists, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for a in artists:
        print(f"{a['name']:<20} {len(a['songs'])} songs")
    for w in warnings:
        print("WARNING:", w)
    print(f"Wrote {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
