#!/usr/bin/env python3
"""Baut die Doku-Website docs/index.html aus docs/manual.md (GitHub Pages: Branch main, Ordner /docs).

Aufruf:  pip install markdown && python tools/build_docs.py
"""
from pathlib import Path
import markdown

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
DONATE = "https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4"
REPO = "https://github.com/albummi/roompilot-card"

md = markdown.Markdown(extensions=["tables", "fenced_code", "toc", "attr_list"], extension_configs={"toc": {"toc_depth": "2-3", "permalink": False}})
body = md.convert((DOCS / "manual.md").read_text(encoding="utf-8"))
toc = md.toc

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>RoomPilot manual - the room card for Home Assistant</title>
<meta name="description" content="RoomPilot is a room card for Home Assistant with a light bar in the color of your light, sensors, windows, locks, switches, covers, batteries, offline devices, alarms, now playing and custom buttons. Visual editor, 4 languages.">
<meta property="og:title" content="RoomPilot - the room card for Home Assistant">
<meta property="og:description" content="Light bar, windows, locks, batteries, alarms and more in one card. Free on HACS.">
<meta property="og:image" content="screenshots/marketing-facebook.png">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ff9800' d='M12 3 2 12h3v8h6v-6h2v6h6v-8h3z'/%3E%3C/svg%3E">
<link rel="stylesheet" href="manual-ui.css">
<script>if(location.protocol!=="file:" && new URLSearchParams(location.search).get("version")!=="stable"){location.replace("preview/"+location.hash);}</script>
</head>
<body>
<header><button class="menu-toggle" type="button" aria-label="Toggle manual navigation" aria-expanded="true" aria-controls="manual-nav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg><span>Menu</span></button><a class="brand" href="#">RoomPilot<small>Documentation</small></a><span class="sp"></span><a class="btn" href="__REPO__">GitHub</a>
<a class="btn donate" href="__DONATE__" target="_blank" rel="noopener">♥ Donate</a></header>
<div class="version-banner" style="padding:10px 24px;background:var(--tint);color:var(--fg);border-bottom:1px solid var(--line);font-size:14px"><strong>Stable 0.8.0</strong> · <a href="preview/">Open 1.0.0 development manual (vacuum, submenus, grouping and confirmations)</a></div>
<div class="wrap">
<button class="menu-backdrop" type="button" aria-label="Close navigation" tabindex="-1"></button><nav id="manual-nav" aria-label="Manual contents"><div class="nav-top"><button class="nav-close" type="button" aria-label="Close menu">×</button><div class="nav-title">Documentation</div><label for="nav-search" hidden>Search documentation</label><input id="nav-search" class="nav-search" type="search" placeholder="Search documentation…"></div><div>__TOC__</div></nav>
<main>
__BODY__
<div class="donate-box"><div><b>RoomPilot is free.</b><br>If it makes your dashboard better, a small donation is very welcome.</div><a class="btn donate" href="__DONATE__" target="_blank" rel="noopener">♥ Donate with PayPal</a></div>
</main>
</div>
<footer>RoomPilot · MIT license · <a href="__REPO__">GitHub</a> · <a href="__REPO__/issues">Report an issue</a></footer>
<script src="manual-ui.js"></script>
</body>
</html>
"""
out = PAGE.replace("__TOC__", toc).replace("__BODY__", body).replace("__DONATE__", DONATE).replace("__REPO__", REPO)
(DOCS / "index.html").write_text(out, encoding="utf-8")
(DOCS / ".nojekyll").write_text("", encoding="utf-8")
print(f"docs/index.html gebaut ({len(out) // 1024} KB)")
