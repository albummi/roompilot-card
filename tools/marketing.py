#!/usr/bin/env python3
"""Regenerate the current manual's four localized lock-dialog screenshots.

The release campaign is generated separately by tools/marketing_campaign.py.
Historical marketing images remain in their corresponding release branches.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
HARNESS = (ROOT / "tools" / "harness.html").as_uri()

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 640, "height": 900}, device_scale_factor=2)
        for lang in ("en", "de", "es", "it"):
            page.goto(f"{HARNESS}?scene=dlg-locks&theme=dark&lang={lang}")
            page.wait_for_function("window.__ready === true")
            page.wait_for_timeout(300)
            page.locator(".rsc-p").screenshot(path=str(SHOTS / f"dialog-locks-{lang}.png"))
        browser.close()

if __name__ == "__main__":
    main()
