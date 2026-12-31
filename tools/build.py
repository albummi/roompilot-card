#!/usr/bin/env python3
"""Baut roompilot-card.js aus den Quelldateien in src/ und translations/*.json.

Die Sprachdateien stehen als einzelne JSON-Dateien in translations/ (eine Datei je Sprache, Schlüssel
identisch zu en.json). Beim Bauen werden sie in die eine JS-Datei eingesetzt, die Home Assistant lädt.

Aufruf:  python tools/build.py
"""
import json
import sys
from pathlib import Path
from source import read_source

ROOT = Path(__file__).resolve().parent.parent
src = read_source(ROOT)
langs = {}
for f in sorted((ROOT / "translations").glob("*.json")):
    langs[f.stem] = json.loads(f.read_text(encoding="utf-8"))

# Prüfung: jede Sprache hat genau die Schlüssel von en.json
en = set(langs["en"])
problems = False
for name, d in langs.items():
    missing, extra = sorted(en - set(d)), sorted(set(d) - en)
    if missing or extra:
        problems = True
        print(f"{name}.json: fehlend={missing} überzählig={extra}")
if problems:
    sys.exit("Sprachdateien sind nicht konsistent.")

marker = "/*__I18N__*/ {}"
if src.count(marker) != 1:
    sys.exit("Platzhalter /*__I18N__*/ fehlt in der Quelldatei.")
out = src.replace(marker, json.dumps(langs, ensure_ascii=False, separators=(",", ":")))
(ROOT / "roompilot-card.js").write_text(out, encoding="utf-8")
print(f"roompilot-card.js gebaut ({len(out) // 1024} KB, Sprachen: {', '.join(langs)})")
