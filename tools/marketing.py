#!/usr/bin/env python3
"""Erzeugt zusätzliche Marketing-Bilder (1200x630) aus den vorhandenen Screenshots in docs/screenshots/.

Aufruf:  python tools/run.py && python tools/marketing.py
Erzeugt: marketing-facebook-4..11.png und dialog-locks-<sprache>.png
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
HARNESS = (ROOT / "tools" / "harness.html").as_uri()
img = lambda n: (SHOTS / n).as_uri()

BASE = """
<html><body style="margin:0"><div style="width:1200px;height:630px;box-sizing:border-box;padding:0 56px;display:flex;gap:40px;align-items:center;
background:linear-gradient(135deg,#0f1220 0%,#1b2340 55%,#2b1f3f 100%);color:#fff;font-family:Roboto,'Segoe UI',system-ui,sans-serif;overflow:hidden">
<div style="width:470px;flex:none"><div style="font-size:64px;font-weight:800;letter-spacing:-1px">RoomPilot</div>
<div style="font-size:27px;margin:6px 0 26px;color:#c9d1ff">__TAG__</div>
<ul style="list-style:none;padding:0;margin:0;font-size:20px;line-height:1.9;color:#e8ebff">__LI__</ul></div>
<div style="flex:1;display:flex;align-items:center;justify-content:center;height:630px">__RIGHT__</div></div></body></html>
"""
shadow = "box-shadow:0 10px 30px rgba(0,0,0,.45);border-radius:14px"


def page(tag, bullets, right):
    return BASE.replace("__TAG__", tag).replace("__LI__", "".join(f"<li>{b}</li>" for b in bullets)).replace("__RIGHT__", right)


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        # 1) Sperr-Dialog in allen Sprachen aus der Test-Umgebung
        pg = b.new_page(viewport={"width": 640, "height": 900}, device_scale_factor=2)
        for lang in ("en", "de", "es", "it"):
            pg.goto(f"{HARNESS}?scene=dlg-locks&theme=dark&lang={lang}")
            pg.wait_for_function("window.__ready === true")
            pg.wait_for_timeout(300)
            pg.locator(".rsc-p").screenshot(path=str(SHOTS / f"dialog-locks-{lang}.png"))
        pg.close()

        slides = {
            "marketing-facebook-10.png": page(
                "Robot vacuum control · 1.0.0",
                ["Cleaning, returning, docked or error", "Start, pause, stop, dock and locate", "Battery and selectable fan speed", "One summary for all room vacuums"],
                f'<img src="{img("dialog-vacuum.png")}" style="width:480px;max-height:550px;object-fit:contain;{shadow}">'),
            "marketing-facebook-11.png": page(
                "Live submenus · 1.0.0",
                ["Up to five shortcuts per element", "Live sensor readings and active colors", "Any Home Assistant action", "One tap on the arrow, no extra card rows"],
                f'<div style="display:flex;flex-direction:column;align-items:center;gap:14px"><img src="{img("card-submenus.png")}" style="width:340px;{shadow}"><img src="{img("dialog-submenu.png")}" style="width:380px;{shadow}"></div>'),
            "marketing-facebook-8.png": page(
                "Lights as a group · 0.9.0",
                ["One bar for the entire light group", "One tap for all lights and individual dimming", "Double tap switches the group", "Temperature, humidity and CO2 averages"],
                f'<img src="{img("dialog-light-group.png")}" style="width:480px;max-height:550px;object-fit:contain;{shadow}">'),
            "marketing-facebook-9.png": page(
                "Safe switching · 0.9.0",
                ["Slide to confirm with a finger", "PIN keypad with automatic confirmation", "Hold until the progress ring fills", "Prevent accidental taps on wall panels"],
                f'<div style="display:grid;grid-template-columns:250px 265px;gap:12px;align-items:center">'
                f'<div style="display:flex;flex-direction:column;gap:16px"><img src="{img("dialog-slide-confirm.png")}" style="width:250px;{shadow}">'
                f'<img src="{img("card-hold-confirm.png")}" style="width:250px;{shadow}"></div>'
                f'<img src="{img("dialog-pin-confirm.png")}" style="width:265px;max-height:530px;object-fit:contain;{shadow}"></div>'),
            "marketing-facebook-4.png": page(
                "Fixed spacing. Any display.",
                ["Same icon size on phone, tablet and wall panel", "A wider card shows more icons per row", "Empty rows disappear by themselves", "Icons in row 1, aligned your way"],
                f'<img src="{img("card-responsive.png")}" style="height:540px;{shadow}">'),
            "marketing-facebook-5.png": page(
                "Everything about the room, one tap away",
                ["Windows, doors and locks", "Switches and shutters you can operate", "Low batteries and offline devices", "Sorted, with the time last seen"],
                f'<div style="display:flex;flex-direction:column;gap:14px;align-items:center">'
                f'<img src="{img("dialog-openings.png")}" style="width:430px;{shadow};align-self:flex-start">'
                f'<img src="{img("dialog-locks.png")}" style="width:430px;{shadow};align-self:flex-end">'
                f'<img src="{img("dialog-batteries.png")}" style="width:430px;{shadow};align-self:flex-start"></div>'),
            "marketing-facebook-6.png": page(
                "Speaks your language",
                ["English · Deutsch · Español · Italiano", "Editor, dialogs and texts follow Home Assistant", "One translation file per language", "Easy to improve on GitHub"],
                '<div style="display:flex;flex-direction:column;gap:12px;align-items:center">'
                + "".join(f'<div style="position:relative"><img src="{img(f"dialog-locks-{l}.png")}" style="width:350px;display:block;{shadow}"><span style="position:absolute;top:-8px;left:-10px;background:#ff9800;color:#111;font-weight:700;font-size:15px;padding:2px 10px;border-radius:12px">{l.upper()}</span></div>' for l in ("en", "de", "es", "it"))
                + "</div>"),
            "marketing-facebook-7.png": page(
                "Alarms the way you like",
                ["Lower, higher, outside a range, true, false", "Icon, large icon, whole card or text", "Your own alarm text with live values", "Pulsing or steady"],
                f'<img src="{img("card-alarm-modes.png")}" style="height:560px;{shadow}">'),
        }
        out = b.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        for name, html in slides.items():
            tmp = ROOT / "tools" / ".marketing-tmp.html"
            tmp.write_text(html, encoding="utf-8")  # aus einer Datei laden, damit file://-Bilder erlaubt sind
            out.goto(tmp.as_uri())
            out.wait_for_timeout(500)
            out.screenshot(path=str(SHOTS / name))
            print("ok", name)
        b.close()
    (ROOT / "tools" / ".marketing-tmp.html").unlink(missing_ok=True)


if __name__ == "__main__":
    main()
