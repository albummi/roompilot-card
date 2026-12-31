#!/usr/bin/env python3
"""Erzeugt die Screenshots (englische Oberfläche) aus tools/harness.html.

Voraussetzung:  pip install playwright && playwright install chromium
Aufruf:         python tools/run.py            (schreibt nach docs/screenshots/)

Die Karten-Bilder zeigen die echte Karte in einer nachgebauten Home-Assistant-Umgebung (Mock-Entitäten).
Die Editor-Bilder (editor-*.png) sind eine vereinfachte Darstellung: ha-form wird hier nur nachgebaut.
Für Marketing und die Dokumentation empfehlen sich zusätzlich echte Screenshots aus dem eigenen Home Assistant.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "docs" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)
URL = (ROOT / "harness.html").as_uri()

# Dateiname -> (Szene, Theme, Ziel)
#   Ziel: "stage" = ganze Fläche, "dialog" = nur der Dialog, "panel:<Titel>" = ein Editor-Abschnitt
SHOTS = {
    "dialog-vacuum.png": ("dlg-vacuum","dark","dialog"),
    "dialog-submenu.png": ("dlg-submenu","dark","stage"),
    "card-submenu-wide.png": ("submenu-wide","dark","stage"),
    "card-submenu-narrow.png": ("dlg-submenu","light","stage"),
    "card-submenus.png": ("card-submenus","dark","stage"),
    "editor-submenus.png": ("editor-submenus","dark","stage"),
    "editor-vacuum.png": ("editor-vacuum","dark","panel:Vacuum"),
    "editor-average-groups.png": ("editor-average-groups","dark","panel:Shutters / covers"),
    "card-average-groups.png": ("card-average-groups","dark","stage"),
    "card-compact-submenu.png": ("compact-submenu","dark","stage"),
    "editor-auto-value.png": ("editor-auto-value","dark","panel:Temperature"),
    "editor-sensor-value.png": ("editor-sensor-value","dark","panel:Temperature"),
    "card-sensor-value.png": ("card-sensor-value","dark","stage"),
    "dialog-expandable-light.png": ("dlg-expandable-light","dark","dialog"),
    "dialog-expandable-switch.png": ("dlg-expandable-switch","dark","dialog"),
    "dialog-light-colors.png": ("dlg-light-colors","dark","dialog"),
    "editor-light-colors.png": ("editor-light-colors","dark","panel:Light"),
    "dialog-light-group.png": ("dlg-light-group", "dark", "dialog"),
    "dialog-sensor-group.png": ("dlg-sensor-group", "dark", "dialog"),
    "dialog-slide-confirm.png": ("dlg-slide", "dark", "dialog"),
    "dialog-pin-confirm.png": ("dlg-pin", "dark", "dialog"),
    "card-hold-confirm.png": ("hold-confirm", "dark", "hold"),
    "card-name-width.png": ("name-width", "dark", "stage"),
    "card-hero-dark.png": ("hero", "dark", "stage"),
    "card-hero-light.png": ("hero", "light", "stage"),
    "card-light-off.png": ("off", "dark", "stage"),
    "card-responsive.png": ("responsive", "dark", "stage"),
    "card-header-icons.png": ("header", "dark", "stage"),
    "card-now-playing.png": ("nowplaying", "dark", "stage"),
    "card-alarms.png": ("alarms", "dark", "stage"),
    "card-text-plain.png": ("plain", "dark", "stage"),
    "card-display-styles.png": ("styles", "dark", "stage"),
    "card-light-bar.png": ("bar", "dark", "stage"),
    "card-visibility-active.png": ("visibility", "dark", "stage"),
    "card-alarm-modes.png": ("alarm-modes", "dark", "stage"),
    "card-text-modes.png": ("text-modes", "dark", "stage"),
    "dialog-confirm.png": ("dlg-confirm", "dark", "dialog"),
    "dialog-power.png": ("dlg-power", "dark", "dialog"),
    "dialog-openings.png": ("dlg-openings", "dark", "dialog"),
    "dialog-locks.png": ("dlg-locks", "dark", "dialog"),
    "dialog-switches.png": ("dlg-switches", "dark", "dialog"),
    "dialog-covers.png": ("dlg-covers", "dark", "dialog"),
    "dialog-batteries.png": ("dlg-batteries", "dark", "dialog"),
    "dialog-offline.png": ("dlg-offline", "dark", "dialog"),
    "editor-general.png": ("editor-general", "dark", "panel:General"),
    "editor-element.png": ("editor-element", "dark", "panel:Light"),
    "editor-entities.png": ("editor-entities", "dark", "panel:Windows / doors"),
    "editor-buttons.png": ("editor-buttons", "dark", "panel:Custom buttons"),
    "editor-alarms.png": ("editor-alarms", "dark", "panel:Alarms"),
    "editor-low-performance.png": ("editor-low-performance", "dark", "panel:Appearance"),
    "card-low-performance.png": ("card-low-performance", "dark", "stage"),
    "editor-frame.png": ("editor-frame", "dark", "panel:Alarms"),
    "editor-preview.png": ("editor-preview", "dark", "panel:Live design preview"),
    "editor-surface-styles.png": ("editor-surface-styles", "dark", "panel:Appearance:last"),
    "editor-design.png": ("editor-design", "dark", "panel:Appearance:last"),
    "editor-order.png": ("editor-order", "dark", "panel:Order and rows"),
}


def shoot(page, scene, theme, target, path):
    page.goto(f"{URL}?scene={scene}&theme={theme}&lang=en")
    if scene == "marketing":
        page.wait_for_function("window.__ready === true")
    else:
        page.wait_for_function("window.__ready === true")
    page.wait_for_timeout(700)  # Übergänge des Balkens abwarten
    if target == "dialog":
        loc = page.locator(".rsc-p")
    elif target.startswith("panel:"):
        parts = target.split(":")
        title = parts[1]
        # Select by the direct summary's actual text (the mock includes icons
        # and a header div). Open ancestor details before taking the shot.
        candidates = page.locator("details")
        indices = candidates.evaluate_all(
            "(els,title)=>els.flatMap((e,i)=>e.querySelector(':scope > summary')?.textContent.trim()===title?[i]:[])",
            title,
        )
        if not indices:
            raise RuntimeError(f"No editor panel {title!r} in {scene}")
        visible = [i for i in indices if candidates.nth(i).is_visible()]
        choices = visible or indices
        index = choices[-1] if len(parts) > 2 and parts[2] == "last" else choices[0]
        loc = candidates.nth(index)
        loc.evaluate("(el)=>{for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;}")
        loc.wait_for(state="visible", timeout=5000)
    elif target == "market":
        loc = page.locator("#market")
    else:
        loc = page.locator("#stage")
    if target == "hold":
        box = page.locator("roompilot-card").first.locator(".pbtn").bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        page.wait_for_timeout(1700)
        try:
            loc.screenshot(path=str(path))
        finally:
            page.mouse.up()
    else:
        loc.screenshot(path=str(path))


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 640, "height": 1100}, device_scale_factor=2)
        page.on("pageerror", lambda e: None if "marketing-ready" in str(e) else print("Seitenfehler:", e))
        for name, (scene, theme, target) in SHOTS.items():
            print("render", name, flush=True)
            shoot(page, scene, theme, target, OUT / name)
            print("ok", name)
        # Current Open Graph link preview only; portrait campaign is generated separately.
        social = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        social.on("pageerror", lambda e: None if "marketing-ready" in str(e) else print("Seitenfehler:", e))
        shoot(social, "marketing", "dark", "market", OUT / "link-preview.png")
        print("ok link-preview.png")
        browser.close()


if __name__ == "__main__":
    main()
