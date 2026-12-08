# Nomal!

Static song-lyrics website (original + English, side by side), hosted on GitHub Pages at https://no-mal.ch.

## Structure

```
index.html, app.js, style.css, CNAME
update_index.py          rebuilds artists/index.json
update_index.bat         double-click wrapper for Windows
artists/
  index.json             GENERATED - do not edit by hand
  stubete-gaeng/
    artist.json          name, language, lang code, order on home page
    songs/
      Du_de.txt          original lyrics
      Du_en.txt          English translation
  lo-leduc/ ...
  gims/ ...              French originals use the suffix _fr.txt
```

## Song file format

### File names

Each song = two plain-text files in `artists/<artist>/songs/`:

| File | Content |
|---|---|
| `<SongID>_de.txt` | Original lyrics (Swiss German) |
| `<SongID>_fr.txt` | Original lyrics (French, e.g. Gims) |
| `<SongID>_ar.txt` | Original lyrics (Arabic) |
| `<SongID>_en.txt` | English translation |

- `<SongID>` must be identical in both files, e.g. `Du_de.txt` + `Du_en.txt`.
- The suffix after the **last** underscore is the language. Underscores inside the ID are fine (`Dini_Mueter_de.txt`).
- Use only letters, digits, `_`, `-`, `.` in names: no spaces, no umlauts (`Baenk`, not `Bänk`). The real title with umlauts goes inside the file.
- The ID appears in the song's web address (`no-mal.ch/#/stubete-gaeng/Du`), so avoid renaming once published.

### File content

```
Song Title
by Artist Name

First line of verse 1
Second line of verse 1

First line of verse 2
...
```

| Line | Rule |
|---|---|
| 1 | Song title, exactly as it should appear on the site (umlauts, apostrophes allowed). Taken from the original-language file. |
| 2 | `by <Artist>`, must start with `by `. Optional, but if present it must be followed by line 3 being blank. |
| 3 | Empty line |
| 4+ | Lyrics. One sung line per text line. Blank line = verse break. |

### Keeping the two columns aligned

The site shows the files side by side **line by line**: line 10 of the original sits next to line 10 of the translation. So:

- Same number of lines in both files.
- Blank lines (verse breaks) at the same positions in both files.
- Translate line for line, without merging or splitting lines.
- Repeated choruses: write them out again in both files (don't use "[Chorus x2]" in one file only).

### Encoding

- Save as **UTF-8** (Notepad / VS Code default). Otherwise umlauts and accents display wrongly.
- Windows (CRLF) or Unix (LF) line endings both work.

### Example

`artists/stubete-gaeng/songs/Du_de.txt`
```
Du
by Stubete Gäng

Weisch, was wär i ohni dich
Au ned meh als halb so vill
```

`artists/stubete-gaeng/songs/Du_en.txt`
```
Du
by Stubete Gäng

You know what I'd be without you
Not even more than half as much
```

### Common mistakes (the update script warns about these)

- Only one of the two files present → song skipped.
- No `_xx` suffix in the file name → file skipped.
- Forgot to run `update_index.bat` after adding files → song not shown on the site.

## Add / remove a song

1. Put (or delete) the two `.txt` files in `artists/<artist>/songs/`.
2. Run `update_index.bat` (or `python update_index.py`).
3. Commit and push in GitHub Desktop.

## Add an artist

1. Create `artists/<new-id>/artist.json` (copy an existing one, change name/language/lang/order).
2. Create `artists/<new-id>/songs/` and add songs.
3. Run the update script, commit, push.

## Right-to-left languages (Arabic etc.)

Set `"lang": "ar"` in the artist's `artist.json` (e.g. `"language": "العربية"`, `"lang": "ar"`). The site then shows that column right-to-left automatically. Same for Hebrew (`he`), Persian (`fa`), Urdu (`ur`). Nothing else to change.

## Local preview

`python -m http.server 8000` in this folder, then open http://localhost:8000/
