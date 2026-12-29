#!/usr/bin/env python3
"""Misst die Arbeit des Browsers (Skript, Layout, Style, Paint) beim Dimmen und bei Zustandswechseln,
optional mit gedrosselter CPU (Näherung für schwache Wanddisplays).

Aufruf:  python tools/perf_frames.py [CPU-Drosselung, z. B. 6] [Karten]
"""
import sys
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
URL = (ROOT / "harness.html").as_uri()
RATE = float(sys.argv[1]) if len(sys.argv) > 1 else 1
N = int(sys.argv[2]) if len(sys.argv) > 2 else 6

JS = """
async ({N,LOW,STYLE}) => {
  const stage = document.getElementById('stage'); stage.innerHTML = '';
  const base = window.__hass; const S = { ...base.states }; const hass = { ...base, states: S };
  const cards = [];
  for (let i = 0; i < N; i++) {
    const el = document.createElement('roompilot-card');
    el.setConfig({ type: 'custom:roompilot-card', area: 'living', name: 'Room ' + i, media_nowplaying: true, low_performance_mode: LOW, ...(STYLE?{card_design_style:'glass',button_design_style:'accent_shadow',alarms:[{entity:'sensor.temp',trigger:'above',value:0,effect:'frame',show:'card'}]}:{}) });
    stage.appendChild(el); el.hass = hass; cards.push(el);
  }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.__push = (k) => {
    S['light.living_room'] = { ...S['light.living_room'], attributes: { ...S['light.living_room'].attributes, brightness: 40 + ((k * 37) % 200) } };
    S['sensor.co2'] = { ...S['sensor.co2'], state: String(500 + ((k * 91) % 1200)) };
    const h = { ...hass, states: S };
    for (const c of cards) c.hass = h;
  };
  return true;
}
"""

def metrics(cdp):
    return {m["name"]: m["value"] for m in cdp.send("Performance.getMetrics")["metrics"]}

def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 800, "height": 1000})
        pg.on("pageerror", lambda e: print("Seitenfehler:", e))
        pg.goto(f"{URL}?scene=flow&theme=dark&lang=en")
        pg.wait_for_function("window.__ready === true")
        cdp = pg.context.new_cdp_session(pg)
        cdp.send("Performance.enable")
        if RATE > 1:
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": RATE})
        pg.evaluate(JS, {"N": N,"LOW":os.environ.get("ROOMPILOT_LOW")=="1","STYLE":os.environ.get("ROOMPILOT_STYLE")=="1"})
        pg.wait_for_timeout(500)
        # 30 Änderungen in 3 Sekunden (alle 100 ms), wie ein Dimmvorgang
        m0 = metrics(cdp)
        pg.evaluate("""async () => { for (let k = 0; k < 30; k++) { window.__push(k); await new Promise(r => setTimeout(r, 100)); } await new Promise(r => setTimeout(r, 600)); }""")
        m1 = metrics(cdp)
        d = lambda k: (m1[k] - m0[k]) * 1000
        print(f"Karten: {N}, CPU-Drosselung: {RATE:g}x, 30 Updates in 3 s")
        print(f"  Skript {d('ScriptDuration'):.0f} ms | Layout {d('LayoutDuration'):.0f} ms | Style {d('RecalcStyleDuration'):.0f} ms | Gesamt {d('TaskDuration'):.0f} ms | Layouts: {int(m1['LayoutCount']-m0['LayoutCount'])}, Style-Neuberechnungen: {int(m1['RecalcStyleCount']-m0['RecalcStyleCount'])}")
        b.close()

if __name__ == "__main__":
    main()
