#!/usr/bin/env python3
"""Performance-Messung der Karte in der Test-Umgebung (tools/harness.html).

Aufruf:  python tools/bench.py [Karten] [Fülleinträge]     (Standard: 20 Karten, 2000 Entitäten)

Gemessen wird in headless Chromium mit Mock-Daten. Die Werte sind Vergleichswerte zwischen
Versionen, keine Absolutwerte für ein Wandtablet (das ist je nach Gerät 3-10x langsamer).
"""
import json
import sys
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
URL = (ROOT / "harness.html").as_uri()
N = int(sys.argv[1]) if len(sys.argv) > 1 else 20
FILL = int(sys.argv[2]) if len(sys.argv) > 2 else 2000

JS = """
async ({N, FILL, LOW}) => {
  const stage = document.getElementById('stage');
  stage.innerHTML = '';
  stage.style.setProperty('--stage-w', '460px');
  const base = window.__hass;
  const S = { ...base.states }, E = { ...base.entities };
  for (let i = 0; i < FILL; i++) {
    const id = 'sensor.fill_' + i;
    S[id] = { entity_id: id, state: String(i % 100), attributes: { friendly_name: 'F' + i, unit_of_measurement: '%' }, last_changed: new Date().toISOString() };
    E[id] = { area_id: i % 20 === 0 ? 'living' : 'anderer' };
  }
  let hass = { ...base, states: S, entities: E };

  // Zähler für Layout-Lesezugriffe (erzwingen ein Reflow)
  const counts = { clientWidth: 0, scrollWidth: 0, rect: 0 };
  const wrap = (proto, name, key) => {
    const d = Object.getOwnPropertyDescriptor(proto, name);
    Object.defineProperty(proto, name, { get() { counts[key]++; return d.get.call(this); }, configurable: true });
  };
  if (!window.__patched) {
    wrap(Element.prototype, 'clientWidth', 'clientWidth');
    wrap(Element.prototype, 'scrollWidth', 'scrollWidth');
    const r = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () { counts.rect++; return r.call(this); };
    window.__patched = true;
  }
  const reset = () => { counts.clientWidth = counts.scrollWidth = counts.rect = 0; };
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = {};

  // 1. Erstaufbau
  reset();
  let t = performance.now();
  const cards = [];
  for (let i = 0; i < N; i++) {
    const el = document.createElement('room-strip-card');
    el.setConfig({ type: 'custom:room-strip-card', area: 'living', name: 'Raum ' + i, media_nowplaying: true, low_performance_mode: LOW,
      alarms: [{ entity: 'sensor.co2', trigger: 'above', value: 1200, show: 'card_text', text: 'CO2 {value}' }] });
    stage.appendChild(el);
    el.hass = hass;
    cards.push(el);
  }
  await frames();
  out.first_ms = performance.now() - t;
  out.first_reads = { ...counts };

  const run = async (n, mutate) => {
    reset();
    const t0 = performance.now();
    for (let k = 0; k < n; k++) {
      mutate(k);
      hass = { ...hass };
      for (const c of cards) c.hass = hass;
    }
    const ms = performance.now() - t0;
    await frames();
    return { ms, per_card_update_us: (ms * 1000) / (n * cards.length), reads: { ...counts } };
  };

  // 2. Änderung einer Entität, die keine der Karten betrifft (der häufigste Fall in einem echten Home Assistant)
  out.irrelevant = await run(2000, (k) => { S['sensor.fill_7'] = { ...S['sensor.fill_7'], state: String(k) }; });
  // 3. Änderung des Lichts (Balken, Text)
  out.light = await run(500, (k) => { S['light.living_room'] = { ...S['light.living_room'], attributes: { ...S['light.living_room'].attributes, brightness: 60 + (k % 150) } }; });
  // 4. Änderung mit Layout-Wechsel (Alarm erscheint und verschwindet)
  out.layout = await run(200, (k) => { S['sensor.co2'] = { ...S['sensor.co2'], state: k % 2 ? '1500' : '600' }; });
  // 5. Größenänderung der Karten
  reset();
  t = performance.now();
  for (let k = 0; k < 10; k++) { stage.style.setProperty('--stage-w', (300 + k * 30) + 'px'); await frames(); }
  out.resize = { ms: performance.now() - t, reads: { ...counts } };
  return out;
}
"""

def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 700, "height": 900})
        pg.on("pageerror", lambda e: print("Seitenfehler:", e))
        pg.goto(f"{URL}?scene=flow&theme=dark")
        pg.wait_for_function("window.__ready === true")
        r = pg.evaluate(JS, {"N": N, "FILL": FILL, "LOW": os.environ.get("ROOMPILOT_LOW")=="1"})
        b.close()
    print(f"\nKarten: {N}, Entitäten im System: {FILL + 25}")
    print(f"Erstaufbau aller Karten:           {r['first_ms']:.0f} ms  (Layout-Lesezugriffe: {sum(r['first_reads'].values())})")
    for key, label in (("irrelevant", "Fremde Entität ändert sich"), ("light", "Licht ändert sich"), ("layout", "Änderung mit Layout-Wechsel")):
        x = r[key]
        print(f"{label:<34} {x['per_card_update_us']:.2f} µs je Karte und Update  (Layout-Lesezugriffe gesamt: {sum(x['reads'].values())})")
    print(f"Größenänderung (10 Schritte):      {r['resize']['ms']:.0f} ms  (Layout-Lesezugriffe: {sum(r['resize']['reads'].values())})")
    print(json.dumps(r))

if __name__ == "__main__":
    main()
