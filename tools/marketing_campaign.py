#!/usr/bin/env python3
"""Generate bilingual 1440x1800 Facebook campaign assets using actual harness screenshots."""
from pathlib import Path
from html import escape
import json
import struct
import sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent.parent
SHOTS=ROOT/"docs/screenshots"
VERSION=sys.argv[1] if len(sys.argv)>1 else "1.1.0"
assert VERSION in ("1.0.1","1.1.0"), VERSION
CAMPAIGN=json.loads((ROOT/f"docs/marketing/campaign-{VERSION}.json").read_text())
CSS="""
*{box-sizing:border-box}body{margin:0;font:26px/1.35 system-ui,Arial,sans-serif;color:#f5f7fb}
.art{width:1080px;height:1350px;padding:58px 60px 40px;background:radial-gradient(ellipse at 92% 10%,#21435b 0,transparent 48%),linear-gradient(145deg,#101827,#192637 62%,#12202e);display:flex;flex-direction:column;gap:22px;overflow:hidden}
.top{display:flex;justify-content:space-between;align-items:center;font-size:26px;font-weight:750}.version{font-size:21px;color:#ffca86;border:1px solid #d99a58;border-radius:20px;padding:6px 15px}
.kicker{font-size:21px;font-weight:800;letter-spacing:2px;color:#ffbc77;margin-top:12px}
h1{font-size:61px;line-height:1.04;letter-spacing:-1.9px;margin:0;font-weight:800}
.lead{font-size:27px;color:#c8d6e5;margin:0}
.visual{height:515px;min-height:0;display:flex;flex:1;align-items:center;justify-content:center;gap:20px;flex-direction:column;padding:17px;background:#0d1523;border:1px solid #33475b;border-radius:28px;overflow:hidden}
.visual.side{flex-direction:row}.visual img{display:block;max-width:100%;max-height:100%;min-height:0;object-fit:contain;filter:drop-shadow(0 10px 12px #0005);border-radius:8px}
.visual.stack img{max-height:47%;width:100%;object-fit:contain}.visual.side img{max-width:48%;max-height:100%}.visual.three{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr}.visual.three img{width:100%;height:100%;min-height:0;object-fit:contain}.visual.three img:nth-child(2){grid-column:2;grid-row:1/3}
.points{display:grid;gap:10px;font-size:24px;color:#e4edf7}.point{display:flex;gap:13px;align-items:baseline}.dot{color:#ffb36b;font-weight:bold}
.footer{border-top:1px solid #486176;padding-top:15px;display:flex;justify-content:space-between;align-items:center;font-size:19px;color:#abc0d2}.footnote{font-size:17px;line-height:1.35;color:#a8bed1;margin:0}
.chart{width:100%;padding:20px 24px}.barrow{margin:17px 0}.barlabel{display:flex;justify-content:space-between;font-size:24px;font-weight:650;margin-bottom:8px}.track{height:32px;background:#23374c;border-radius:8px}.bar{height:100%;border-radius:8px}.big{font-size:48px;color:#75dcb1;font-weight:800;margin:15px 0 0}.small{font-size:21px;color:#b8cddd}
"""
def render(item,lang,index):
    d=item[lang]
    if item["slug"]=="performance" and VERSION=="1.0.1":
        barrows=[]
        for label,val,color in [("1.0.0",889,"#73859a"),("1.0.1 Standard",660,"#62a7e5"),("1.0.1 Low",585,"#63c99b")]:
            barrows.append(f'<div class="barrow"><div class="barlabel"><span>{label}</span><span>{val} ms</span></div><div class="track"><div class="bar" style="width:{val/889*100:.3f}%;background:{color}"></div></div></div>')
        extra="weniger Browser-Task-Zeit · Low vs. 1.0.0" if lang=="de" else "less browser task time · Low vs. 1.0.0"
        visual='<div class="visual"><div class="chart">'+''.join(barrows)+'<div class="big">−34.2%</div><div class="small">'+escape(extra)+'</div></div></div>'
        foot="¹ Synthetischer Chromium-Benchmark, kein echter NSPanel-Test. 20 Karten für Lichtupdates; 6 Karten mit 6× CPU-Drosselung für Browser- und Menütests." if lang=="de" else "¹ Synthetic Chromium benchmark, not real NSPanel hardware. 20 cards for light updates; 6 cards at 6× CPU slowdown for browser and menu tests."
    else:
        layout="three" if len(item["shots"])==3 else "side" if item["slug"] in ("groups","low-performance","customize") else "stack"
        visual='<div class="visual '+layout+'">'+''.join(f'<img src="{(SHOTS / n).as_uri()}" alt="{escape(n)}">' for n in item["shots"])+'</div>'
        foot="Screenshots: echte RoomPilot-Karte mit simulierten HA-Entitäten; Editor nachgebildet." if lang=="de" else "Screenshots: actual RoomPilot card with simulated HA entities; editor is mocked."
    bullets=''.join('<div class="point"><span class="dot">•</span><span>'+escape(x)+'</span></div>' for x in d["bullets"])
    return f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><main class="art"><div class="top"><span>RoomPilot <span style="color:#ffb36b">●</span></span><span class="version">v{VERSION} · Home Assistant</span></div><div class="kicker">{escape(d["k"])}</div><h1>{escape(d["title"])}</h1><p class="lead">{escape(d["lead"])}</p>{visual}<div class="points">{bullets}</div><p class="footnote">{escape(foot)}</p><div class="footer"><span>github.com/albummi/roompilot-card</span><span>{index:02d}/{len(CAMPAIGN):02d}</span></div></main>'
def main():
    tmp=ROOT/"tools"/".campaign-tmp.html"
    try:
        with sync_playwright() as p:
            b=p.chromium.launch()
            pg=b.new_page(viewport={"width":1080,"height":1350},device_scale_factor=4/3)
            for lang in ("de","en"):
                for i,item in enumerate(CAMPAIGN,1):
                    tmp.write_text(render(item,lang,i),encoding="utf-8")
                    pg.goto(tmp.as_uri())
                    pg.wait_for_function("Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)")
                    pg.evaluate("document.fonts.ready")
                    assert pg.locator(".art").evaluate("e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1"),item["slug"]
                    assert pg.locator(".visual").evaluate("e=>e.clientHeight>=200"),item["slug"]
                    assert pg.locator(".footer").evaluate("e=>e.getBoundingClientRect().bottom<=1350"),item["slug"]
                    assert pg.locator("img").evaluate_all("els=>els.every(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=p.top-1&&r.bottom<=p.bottom+1&&r.left>=p.left-1&&r.right<=p.right+1})"),item["slug"]
                    name=f"facebook-{VERSION}-{lang}-{i:02d}-{item['slug']}.png"
                    pg.screenshot(path=str(SHOTS/name))
                    assert struct.unpack(">II",(SHOTS/name).read_bytes()[16:24])==(1440,1800),name
                    print("ok",name,flush=True)
            b.close()
    finally:
        tmp.unlink(missing_ok=True)
if __name__=="__main__":
    main()
